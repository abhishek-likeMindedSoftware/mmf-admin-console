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
import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router';
import { baseApi } from '@/api/baseApi';
import { useReplyMutation, useSetThreadClosedMutation, useThreadQuery, useThreadsQuery } from '@/api/messagesApi';
import { paths } from '@/app/paths';

/** Fresh as soon as a student writes: the server says "a conversation changed" and the lists ask the API again. */
function useLiveThreads() {
  const dispatch = useDispatch();
  useEffect(() => {
    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/messages', { accessTokenFactory: () => tokenStore.get() ?? '' })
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
          <div className="col-lg-5">
            <ThreadList threads={threads.data} selected={id} />
          </div>
          <div className="col-lg-7">{id ? <Conversation id={id} /> : <Pick count={threads.data.length} />}</div>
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

function ThreadList({ threads, selected }: { threads: ConsoleThreadRowDto[]; selected?: string }) {
  return (
    <SectionCard title={`Conversations (${threads.length})`}>
      {threads.length === 0 ? (
        <p className="text-secondary mb-0">Nothing here yet.</p>
      ) : (
        <ul className="list-group list-group-flush">
          {threads.map((t) => (
            <li key={t.id} className={`list-group-item px-0 ${t.id === selected ? 'bg-body-secondary' : ''}`}>
              <Link to={paths.message(t.id)} className="text-decoration-none d-block px-2 py-1">
                <span className="d-flex justify-content-between gap-2">
                  <span className={t.unreadCount > 0 ? 'fw-bold' : 'fw-semibold'}>{t.studentName}</span>
                  <span className="small text-secondary">
                    <DateText value={t.lastMessageAt} format="date" />
                  </span>
                </span>
                <span className="d-block small text-body">{t.subject}</span>
                <span className="d-flex justify-content-between gap-2 small text-secondary">
                  <span className="text-truncate">{t.preview}</span>
                  <span className="d-flex gap-1 flex-shrink-0">
                    {t.status === 'Closed' && <span className="badge text-bg-secondary">Closed</span>}
                    {t.unreadCount > 0 && <span className="badge text-bg-primary">{t.unreadCount} new</span>}
                  </span>
                </span>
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
  const end = useRef<HTMLDivElement>(null);
  const closed = thread.status === 'Closed';

  // A block body: the effect must return nothing (scrollIntoView's result would be taken as a clean-up function).
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [thread.messages.length]);

  const send = async () => {
    const result = await reply({ id: thread.id, body }).unwrap().catch(() => null);
    if (result) setBody('');
  };

  return (
    <SectionCard
      title={thread.subject}
      headerActions={
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          disabled={closing.isLoading}
          onClick={() => void setClosed({ id: thread.id, closed: !closed })}
        >
          {closed ? 'Reopen' : 'Close conversation'}
        </button>
      }
    >
      <p className="small text-secondary">
        {thread.studentName} (SASID ending {thread.sasidLast4}) · with {thread.with}
      </p>
      <div className="d-flex flex-column gap-2 mb-3" style={{ maxHeight: '45vh', overflowY: 'auto' }} aria-live="polite">
        {thread.messages.map((m) => {
          const student = m.senderType === 'Student';
          return (
            <div key={m.id} className={`p-2 rounded border ${student ? 'bg-body-tertiary me-5' : 'bg-primary-subtle ms-5'}`}>
              <div className="small text-secondary d-flex justify-content-between gap-2">
                <span className="fw-semibold">{m.senderLabel}</span>
                <DateText value={m.sentAt} />
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{m.body}</div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <FormAlert message={replying.error ? messageFor(replying.error) : undefined} />
      {closed ? (
        <p className="text-secondary mb-0">This conversation is closed. Reopen it to reply.</p>
      ) : (
        <>
          <label htmlFor="reply" className="form-label fw-semibold">
            Your reply
          </label>
          <textarea id="reply" className="form-control mb-2" rows={3} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
          <button type="button" className="btn btn-primary" disabled={replying.isLoading || body.trim().length < 2} onClick={() => void send()}>
            {replying.isLoading ? 'Sending...' : 'Send reply'}
          </button>
        </>
      )}
    </SectionCard>
  );
}
