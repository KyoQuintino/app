import { Link } from "react-router-dom";
import { SignIn } from "@clerk/react";
import { BookOpenText } from "lucide-react";

export default function SignInPage() {
  return (
    <div className="flex min-h-svh bg-background">
      <div className="hidden flex-1 flex-col justify-between bg-[#1C1917] p-12 text-[#FAF7F2] lg:flex">
        <Link to="/" data-testid="signin-brand-link" className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <BookOpenText className="size-5" aria-hidden />
          </span>
          <span className="font-heading text-lg font-semibold">E-book para toda família</span>
        </Link>
        <div className="space-y-4">
          <h1 className="font-heading text-4xl leading-snug">O painel onde as histórias ganham vida.</h1>
          <p className="max-w-md text-white/70">
            Gerencie o catálogo, os links de checkout da Hotmart e as mensagens das famílias leitoras.
          </p>
        </div>
        <p className="text-xs text-white/50">Leitura em família, todos os dias.</p>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp />
      </div>
    </div>
  );
}
