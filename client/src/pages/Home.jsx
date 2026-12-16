import { Link } from 'react-router-dom';
import FloatingDots from '../components/FloatingDots';
import './Home.css';

const FEATURES = [
    {
        title: 'Arrangements, reminders and tasks',
        text: 'Each category works its own way: arrangements have a time and guests, reminders a moment, tasks a due date.',
    },
    {
        title: 'Shared calendars',
        text: 'Invite people as editors or viewers. Changes and removed events reach everyone in a few seconds.',
    },
    {
        title: 'Week, month and year',
        text: 'Switch views, filter by category, search events and see the public holidays of your country.',
    },
];

// The public main page: what guests see at "/". Signed-in users get the calendar there.
export default function Home() {
    return (
        <main className="home">
            <FloatingDots />
            <section className="home-hero" aria-labelledby="home-title">
                <p className="home-brand">Chronos</p>
                <h1 id="home-title" className="home-title">Plan arrangements, reminders and tasks in one calendar</h1>
                <p className="home-lead">
                    A web calendar for you and your team: invite people by email, share calendars and keep everyone on the same schedule.
                </p>
                <div className="home-actions">
                    <Link className="home-button is-primary" to="/sign-up">Sign up</Link>
                    <Link className="home-button" to="/sign-in">Sign in</Link>
                </div>
            </section>

            <ul className="home-features">
                {FEATURES.map((feature) => (
                    <li key={feature.title} className="home-feature">
                        <h2>{feature.title}</h2>
                        <p>{feature.text}</p>
                    </li>
                ))}
            </ul>
        </main>
    );
}
