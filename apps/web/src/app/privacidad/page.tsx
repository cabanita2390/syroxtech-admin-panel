import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { privacyConfig } from '@/config/privacy';

export const metadata: Metadata = { title: privacyConfig.title };

/** Página pública (sin sesión): qué guarda el panel en el navegador y por qué. */
export default function PrivacyPage() {
  return (
    <main className="flex min-h-svh justify-center bg-muted/30 px-4 py-12">
      <article className="w-full max-w-2xl rounded-xl border bg-card px-6 py-10 shadow-sm sm:px-10">
        <header className="mb-8 grid gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <h1 className="text-3xl font-bold tracking-tight">{privacyConfig.title}</h1>
          <p className="text-muted-foreground">{privacyConfig.intro}</p>
        </header>
        <div className="grid gap-6">
          {privacyConfig.sections.map((section) => (
            <section key={section.title} className="grid gap-2">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
        <footer className="mt-10 border-t pt-6">
          <Button variant="outline" asChild>
            {/* "/" lleva al panel con sesión o al login sin ella (lo decide el proxy). */}
            <Link href="/">
              <ArrowLeft className="size-4" /> Volver
            </Link>
          </Button>
        </footer>
      </article>
    </main>
  );
}
