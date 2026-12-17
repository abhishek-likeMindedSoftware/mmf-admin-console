import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import {
  type ConsoleThreadDto,
  type ConsoleThreadRowDto,
  DateText,
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingPlaceholder,
  PageHeader,
  SectionCard,
  tokenStore,
  useErrorMessage,
} from '@mmf/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router';
import { baseApi } from '@/api/baseApi';
import { useReplyMutation, useSetThreadClosedMutation, useThreadQuery, useThreadsQuery } from '@/api/messagesApi';
import { paths } from '@/app/paths';
import { env } from '@/config/env';

/** On the API's host, not the console's: once deployed they are different sites. */
const HUB_URL = `${env.hubBaseUrl}/hubs/messages`;

/** Fresh as soon as a student writes: the server says "a conversation changed" and the lists ask the API again. */
function useLiveThreads() {
  const dispatch = useDispatch();
  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL, { accessTokenFactory: () => tokenStore.get() ?? '' })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build();
    const refresh = () => dispatch(baseApi.util.invalidateTags(['Threads']));
    connection.on('ThreadChanged', refresh);
    connection.onreconnected(refresh);
    connection.start().catch(() => undefined);
    return () => {
      connection.off('ThreadChanged', refresh);
      if (connection.state !== HubConnectionState.Disconnected) void connection.stop();
    };
  }, [dispatch]);
}

/** `/messages` and `/messages/:id` The inbox: conversations on the left, the open one on the right. */
export function MessagesPage() {
  const { id } = useParams();
  const threads = useThreadsQuery();
  useLiveThreads();

  return (
    <>
      <PageHeader
        title="Messages"
        subtitle="Questions from students. Open one to read it and reply; the student sees your reply right away."
        breadcrumbs={[{ label: 'Home', to: paths.overview }, { label: 'Messages' }]}
      />
      {threads.isLoading ? (
        <LoadingPlaceholder label="Loading the messages" lines={6} />
      ) : threads.error || !threads.data ? (
        <ErrorState error={threads.error} onRetry={() => void threads.refetch()} />
      ) : (
        <div className="row g-3">
          <div className="col-lg-4 col-xl-3">
            <ThreadList threads={threads.data} selected={id} />
          </div>
          <div className="col-lg-8 col-xl-9">{id ? <Conversation id={id} /> : <Pick count={threads.data.length} />}</div>
        </div>
      )}
    </>
  );
}

function Pick({ count }: { count: number }) {
  return (
    <SectionCard title="Conversation">
      <EmptyState
        icon="bi-chat-dots"
        title={count === 0 ? 'No messages yet' : 'Choose a conversation'}
        description={count === 0 ? 'When a student writes to DHE or a college, it shows up here.' : 'Pick one from the list to read it and reply.'}
      />
    </SectionCard>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

function ThreadList({ threads, selected }: { threads: ConsoleThreadRowDto[]; selected?: string }) {
  const [search, setSearch] = useState('');
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => `${t.studentName} ${t.subject} ${t.preview}`.toLowerCase().includes(q));
  }, [threads, search]);

  return (
    <SectionCard title={`Conversations (${threads.length})`}>
      <div className="mmf-chat-search mb-2">
        <i className="bi bi-search" aria-hidden="true" />
        <label htmlFor="thread-search" className="visually-hidden">
          Search conversations
        </label>
        <input
          id="thread-search"
          type="search"
          className="form-control"
          placeholder="Search conversations"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {shown.length === 0 ? (
        <p className="text-secondary mb-0" aria-live="polite">
          {threads.length === 0 ? 'Nothing here yet.' : 'No conversations match your search.'}
        </p>
      ) : (
        <ul className="mmf-threads">
          {shown.map((t) => (
            <li key={t.id}>
              <Link to={paths.message(t.id)} className={t.id === selected ? 'active' : ''} aria-current={t.id === selected ? 'page' : undefined}>
                <span className="mmf-chat-avatar" aria-hidden="true">
                  {initials(t.studentName)}
                </span>
                <span className="txt">
                  <span className="d-flex justify-content-between gap-2">
                    <span className={t.unreadCount > 0 ? 'subj unread' : 'subj'}>{t.studentName}</span>
                    <small>
                      <DateText value={t.lastMessageAt} format="date" />
                    </small>
                  </span>
                  <small className="text-truncate">{t.subject}</small>
                  <small className="text-truncate">{t.preview}</small>
                </span>
                {t.status === 'Closed' && <span className="badge text-bg-secondary">Closed</span>}
                {t.unreadCount > 0 && (
                  <span className="badge rounded-pill text-bg-danger">
                    {t.unreadCount}
                    <span className="visually-hidden"> new</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function Conversation({ id }: { id: string }) {
  const thread = useThreadQuery(id);
  if (thread.isLoading) return <LoadingPlaceholder label="Loading the conversation" lines={5} />;
  if (thread.error || !thread.data) return <ErrorState error={thread.error} onRetry={() => void thread.refetch()} />;
  return <Open key={thread.data.id} thread={thread.data} />;
}

function Open({ thread }: { thread: ConsoleThreadDto }) {
  const messageFor = useErrorMessage();
  const [reply, replying] = useReplyMutation();
  const [setClosed, closing] = useSetThreadClosedMutation();
  const [body, setBody] = useState('');
  const end = useRef<HTMLLIElement>(null);
  const closed = thread.status === 'Closed';

  // A block body: the effect must return nothing (scrollIntoView's result would be taken as a clean-up function).
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [thread.messages.length]);

  const send = async () => {
    const result = await reply({ id: thread.id, body }).unwrap().catch(() => null);
    if (result) setBody('');
  };

  return (
    <section className="mmf-chat" aria-label={thread.subject}>
      <header className="mmf-chat-head">
        <span className="mmf-chat-avatar" aria-hidden="true">
          {initials(thread.studentName)}
        </span>
        <div className="flex-grow-1 min-w-0">
          <h2>{thread.subject}</h2>
          <small>
            {thread.studentName} (SASID ending {thread.sasidLast4}) · with {thread.with}
          </small>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          disabled={closing.isLoading}
          onClick={() => void setClosed({ id: thread.id, closed: !closed })}
        >
          {closed ? 'Reopen' : 'Close conversation'}
        </button>
      </header>
      <ol className="mmf-chat-body" aria-live="polite">
        {thread.messages.map((m) => (
          <li key={m.id} className={m.senderType === 'Student' ? 'them' : 'me'}>
            <div className="bubble">
              <div className="who">{m.senderLabel}</div>
              <div className="text">{m.body}</div>
              <div className="when">
                <DateText value={m.sentAt} />
              </div>
            </div>
          </li>
        ))}
        <li ref={end} aria-hidden="true" />
      </ol>
      {replying.error && <FormAlert message={messageFor(replying.error)} />}
      {closed ? (
        <p className="mmf-chat-closed">
          <i className="bi bi-lock me-1" aria-hidden="true" />
          This conversation is closed. Reopen it to reply.
        </p>
      ) : (
        <form
          className="mmf-chat-reply"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label htmlFor="reply" className="visually-hidden">
            Your reply
          </label>
          <textarea id="reply" className="form-control" rows={2} maxLength={2000} placeholder="Write a reply" value={body} onChange={(e) => setBody(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={replying.isLoading || body.trim().length < 2}>
            <i className="bi bi-send me-1" aria-hidden="true" />
            {replying.isLoading ? 'Sending...' : 'Send'}
          </button>
        </form>
      )}
    </section>
  );
}
