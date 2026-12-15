import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../utils/eventColors';
import '../calendar/EventPreview.css';
import './CalendarInfo.css';

const ROLES = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' };
const ROLE_ORDER = Object.keys(ROLES);
const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

const byRole = (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role);

// The current user goes first whatever the role is, the others go by role: owner, editors, viewers.
const sortMembers = (members, currentUserId) => [...members].sort((a, b) =>
    Number(b.userId === currentUserId) - Number(a.userId === currentUserId) || byRole(a, b));

function RoleBadge({ role }) {
    return <span className="event-preview-status">{ROLES[role] ?? ROLES.viewer}</span>;
}

const TRASH_PATH = 'M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 10v7M14 10v7';
const PENCIL_PATH = 'M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20M14.5 6l3.5 3.5';

function ButtonIcon({ path }) {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={path} />
        </svg>
    );
}

function Confirm({ calendar, action, onCancel, onConfirm }) {
    const leaving = action === 'leave';
    return (
        <div className="calendar-delete-backdrop" onMouseDown={onCancel}>
            <div className="calendar-delete-modal" role="alertdialog" aria-modal="true"
                aria-labelledby="calendar-confirm-title" onMouseDown={(event) => event.stopPropagation()}>
                <span className="calendar-delete-icon" aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d={leaving
                            ? 'M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4'
                            : TRASH_PATH} />
                    </svg>
                </span>
                <h2 id="calendar-confirm-title">{leaving ? 'Leave calendar?' : 'Delete calendar?'}</h2>
                {leaving ? (
                    <p>
                        <strong>{calendar.name}</strong> will be removed from your account. It will remain available
                        to its owner and other members.
                    </p>
                ) : (
                    <p>
                        Are you sure you want to delete <strong>{calendar.name}</strong> and all of its events?
                    </p>
                )}
                <div className="calendar-delete-actions">
                    <button type="button" onClick={onCancel}>Cancel</button>
                    <button type="button" className="calendar-delete-confirm" onClick={onConfirm}>
                        {leaving ? 'Leave' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// What is known about a calendar; the owner can go on to editing or delete it (not the main one), a member can leave it.
// "details" is the calendar with its members, null while it is loading.
export function CalendarInfoContent({ calendar, details, currentUserId, closeRef, onClose, onEdit, onAskDelete, onAskLeave }) {
    const isHolidays = calendar.type === 'holidays';
    const isOwner = calendar.role === 'owner';
    const color = calendar.colorHex ?? (EVENT_COLORS[calendar.color] ?? EVENT_COLORS.blue).bg;

    return (
        <section className="event-preview calendar-info scroll-card" role="dialog" aria-modal="true"
            aria-labelledby="calendar-info-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="event-preview-header">
                <div>
                    <span className="calendar-info-color" style={{ background: color }} />
                    <h2 id="calendar-info-title">{calendar.name}</h2>
                </div>
                <button ref={closeRef} type="button" onClick={onClose} aria-label="Close">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                        <path d="M7 7l10 10M17 7 7 17" />
                    </svg>
                </button>
            </header>

            <dl className="event-preview-details">
                {isHolidays && calendar.region && (
                    <div><dt>Country</dt><dd>{countryNames.of(calendar.region)}</dd></div>
                )}
                {!isHolidays && calendar.description && <div><dt>Description</dt><dd>{calendar.description}</dd></div>}
                {!isHolidays && (
                    <div className="event-preview-participants">
                        <dt>Participants</dt>
                        <dd>
                            {!details && <span>Loading...</span>}
                            {details && sortMembers(details.members, currentUserId).map((member) => (
                                <span key={member.userId}>
                                    <span>
                                        {member.name || member.login}{member.userId === currentUserId && ' (you)'}
                                        <small className="calendar-info-login">@{member.login}</small>
                                    </span>
                                    <RoleBadge role={member.role} />
                                </span>
                            ))}
                            {details && [...details.pendingInvites].sort(byRole).map((invite) => (
                                <span key={invite.email}>
                                    <span>
                                        {invite.email}
                                        <small className="calendar-info-login">invited</small>
                                    </span>
                                    <RoleBadge role={invite.role} />
                                </span>
                            ))}
                        </dd>
                    </div>
                )}
            </dl>

            {!isHolidays && (
                <footer className="event-preview-actions">
                    {isOwner ? (
                        <>
                            {calendar.canBeDeleted && (
                                <button type="button" className="event-preview-delete" onClick={onAskDelete}>
                                    <ButtonIcon path={TRASH_PATH} />Delete
                                </button>
                            )}
                            <button type="button" className="event-preview-edit" onClick={onEdit}>
                                <ButtonIcon path={PENCIL_PATH} />Edit
                            </button>
                        </>
                    ) : (
                        <button type="button" className="event-preview-delete" onClick={onAskLeave}>Leave</button>
                    )}
                </footer>
            )}
        </section>
    );
}

export default function CalendarInfo({ calendar, details, currentUserId, onClose, onEdit, onDelete, onLeave }) {
    const [confirm, setConfirm] = useState(null);
    const closeRef = useRef(null);
    const escapeRef = useRef(null);

    useEffect(() => {
        escapeRef.current = () => (confirm ? setConfirm(null) : onClose());
    }, [confirm, onClose]);

    useEffect(() => {
        closeRef.current?.focus();
        const handleKey = (event) => {
            if (event.key === 'Escape') escapeRef.current();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, []);

    return createPortal(
        <>
            <div className="event-preview-backdrop" onMouseDown={onClose}>
                <CalendarInfoContent calendar={calendar} details={details} currentUserId={currentUserId}
                    closeRef={closeRef} onClose={onClose} onEdit={() => onEdit(calendar)}
                    onAskDelete={() => setConfirm('delete')} onAskLeave={() => setConfirm('leave')} />
            </div>
            {confirm && (
                <Confirm calendar={calendar} action={confirm} onCancel={() => setConfirm(null)}
                    onConfirm={() => {
                        setConfirm(null);
                        (confirm === 'leave' ? onLeave : onDelete)(calendar.id);
                    }} />
            )}
        </>,
        document.body
    );
}
