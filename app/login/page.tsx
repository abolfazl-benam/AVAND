import LoginForm from "@/components/LoginForm";
import { CalendarDays, Users, Wallet } from "lucide-react";
import { fa } from "@/lib/fa";

export const metadata = { title: fa.login.title };

export default function LoginPage() {
  const benefits = [
    { Icon: CalendarDays, text: fa.login.planClasses },
    { Icon: Users, text: fa.login.manageStudents },
    { Icon: Wallet, text: fa.login.trackPayments },
  ];
  return (
    <main className="mm-auth-page">
      <div className="mm-auth-shell">
        <section className="mm-auth-brand">
          <div className="mm-brand">
            <span className="mm-logo" aria-hidden="true">م</span>
            <span>{fa.appName}</span>
          </div>
          <div className="mm-auth-intro">
            <h1>{fa.login.welcome}</h1>
            <ul>
              {benefits.map(({ Icon, text }) => (
                <li key={text}><Icon size={22} aria-hidden="true" /><span>{text}</span></li>
              ))}
            </ul>
          </div>
        </section>
        <section className="mm-auth-form-area">
          <LoginForm />
        </section>
      </div>
    </main>
  );
}
