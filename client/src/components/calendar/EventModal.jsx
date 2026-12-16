import EventForm from './EventForm';
import ModalFrame from './ModalFrame';

export default function EventModal({
    date,
    event,
    calendars = [],
    defaults,
    onSave,
    onClose,
}) {
    return (
        <ModalFrame title={event ? `Edit ${event.category}` : 'Create event'} onClose={onClose}>
            <EventForm
                event={event}
                defaults={{ date, ...defaults }}
                calendars={calendars}
                onSubmit={onSave}
                submitLabel={event ? 'Save changes' : 'Create event'}
            />
        </ModalFrame>
    );
}
