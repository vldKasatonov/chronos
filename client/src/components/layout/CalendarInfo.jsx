import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EVENT_COLORS } from '../../utils/eventColors';
import ButtonIcon from '../ButtonIcon';
import Person from '../Person';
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

function Confirm({ calendar, action, onCancel, onConfirm }) {
    const leaving = action === 'leave';
    return (
        <div className="calendar-delete-backdrop" onMouseDown={onCancel}>
            <div className="calendar-delete-modal" role="alertdialog" aria-modal="true"
                aria-labelledby="calendar-confirm-title" onMouseDown={(event) => event.stopPropagation()}>
                <span className="calendar-delete-icon" aria-hidden="true">
                    <ButtonIcon name={leaving ? 'leave' : 'trash'} size={26} />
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
                        <ButtonIcon name={leaving ? 'leave' : 'trash'} />{leaving ? 'Leave' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// What is known about a calendar; the owner can go on to editing or delete it (not the main one), a member can leave it.
// Everyone can change the color of the national holidays for himself.
// "details" is the calendar with its members, null while it is loading.
export function CalendarInfoContent({ calendar, details, currentUserId, closeRef, onClose, onEdit, onEditParticipants, onAskDelete, onAskLeave }) {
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
                                    {/* Only the owner, who invites people, gets their emails. */}
                                    <Person name={member.name} email={member.email} avatar={member.avatar}
                                        isYou={member.userId === currentUserId} />
                                    <RoleBadge role={member.role} />
                                </span>
                            ))}
                            {details && [...details.pendingInvites].sort(byRole).map((invite) => (
                                <span key={invite.email}>
                                    <Person email={invite.email} note="invited" />
                                    <RoleBadge role={invite.role} />
                                </span>
                            ))}
                        </dd>
                    </div>
                )}
            </dl>

            <footer className="event-preview-actions">
                {isOwner || isHolidays ? (
                    <>
                        {calendar.canBeDeleted && (
                            <button type="button" className="event-preview-delete" onClick={onAskDelete}>
                                <ButtonIcon name="trash" />Delete
                            </button>
                        )}
                        {!isHolidays && (
                            <button type="button" onClick={onEditParticipants}>
                                <ButtonIcon name="people" />Participants
                            </button>
                        )}
                        <button type="button" className="event-preview-edit" onClick={onEdit}>
                            <ButtonIcon name="pencil" />Edit
                        </button>
                    </>
                ) : (
                    <button type="button" className="event-preview-delete" onClick={onAskLeave}>
                        <ButtonIcon name="leave" />Leave
                    </button>
                )}
            </footer>
        </section>
    );
}

export default function CalendarInfo({ calendar, details, currentUserId, onClose, onEdit, onEditParticipants, onDelete, onLeave }) {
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
                    onEditParticipants={() => onEditParticipants(calendar)}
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
