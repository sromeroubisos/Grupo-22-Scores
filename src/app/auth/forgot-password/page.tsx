'use client'

import { FormEvent, Suspense, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getAuthErrorMessage } from '@/lib/auth/errors'
import { passwordRecoveryRedirect } from '@/lib/auth/passwordRecovery'
import styles from '../../login/login.module.css'
import AuthErrorBanner from '../../login/components/AuthErrorBanner'
import AuthSuccessBanner from '../../login/components/AuthSuccessBanner'

function normalizeEmail(value: string): string {
    return value.trim().toLowerCase()
}

export default function ForgotPasswordPage() {
    return (
        <Suspense fallback={null}>
            <ForgotPasswordContent />
        </Suspense>
    )
}

function ForgotPasswordContent() {
    const enlaceFallido = useSearchParams().get('error') === 'enlace'
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(
        enlaceFallido
            ? 'El enlace vencio, ya se uso o se abrio en otro navegador. Pedi uno nuevo y abrilo en este mismo dispositivo.'
            : null,
    )
    const [success, setSuccess] = useState<string | null>(null)
    const submittingRef = useRef(false)

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (submittingRef.current) return
        setError(null)
        setSuccess(null)

        const normalizedEmail = normalizeEmail(email)
        if (!normalizedEmail) {
            setError('Ingresa un email valido')
            return
        }

        submittingRef.current = true
        setLoading(true)
        try {
            const supabase = createClient()
            const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
                redirectTo: passwordRecoveryRedirect(window.location.origin),
            })

            if (resetError) throw resetError

            // Supabase contesta OK tambien cuando el email no tiene cuenta. No se
            // confirma cual de las dos paso, pero tampoco se promete un mail.
            setSuccess('Si hay una cuenta con ese email, te va a llegar un enlace para cambiar la contrasena. Si no llega, revisa el correo no deseado y que sea el mismo email con el que te registraste.')
        } catch (err: unknown) {
            setError(getAuthErrorMessage(err, 'No pudimos enviar el email de recuperacion'))
        } finally {
            submittingRef.current = false
            setLoading(false)
        }
    }

    return (
        <main className={styles.tectonicPage}>
            <section className={styles.loginCard}>
                <AuthErrorBanner message={error} />
                <AuthSuccessBanner message={success} />

                <div className={styles.cardHeader}>
                    <span className={styles.logo}>G22SCORES</span>
                    <h1 className={styles.title}>Recuperar contrasena</h1>
                    <p className={styles.subtitle}>Te enviaremos un enlace para definir una nueva clave.</p>
                </div>

                <form onSubmit={handleSubmit} className={styles.emailForm}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            className={styles.input}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="nombre@ejemplo.com"
                            autoComplete="email"
                            required
                        />
                    </div>

                    <button type="submit" className={styles.submitBtn} disabled={loading}>
                        {loading ? 'Enviando...' : 'Enviar email de recuperacion'}
                    </button>
                </form>

                <div className={styles.footerLink}>
                    <Link href="/login" className={styles.linkAccent}>Volver a iniciar sesion</Link>
                </div>
            </section>
        </main>
    )
}
