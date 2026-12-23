'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { getAuthErrorMessage, isAuthRateLimitError } from '@/lib/auth/errors'
import { readRecoveryToken } from '@/lib/auth/passwordRecovery'
import styles from '../../login/login.module.css'
import AuthErrorBanner from '../../login/components/AuthErrorBanner'
import AuthSuccessBanner from '../../login/components/AuthSuccessBanner'

export default function UpdatePasswordPage() {
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [checkingSession, setCheckingSession] = useState(true)
    const [ready, setReady] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)
    // Token del enlace del mail, sin canjear. Es de un solo uso y se gasta recien
    // al guardar: los filtros de correo abren los enlaces solos y lo quemarian.
    const recoveryTokenRef = useRef<string | null>(null)
    const supabase = createClient()

    useEffect(() => {
        let isMounted = true

        const token = readRecoveryToken(window.location.hash)
        if (token) {
            recoveryTokenRef.current = token
            // Que no quede en la barra ni en el historial.
            window.history.replaceState(null, '', window.location.pathname)
        }

        const loadSession = async () => {
            if (recoveryTokenRef.current) {
                setReady(true)
                setCheckingSession(false)
                return
            }

            const { data, error: sessionError } = await supabase.auth.getSession()

            if (!isMounted) return

            if (sessionError) {
                setError(sessionError.message)
                setReady(false)
            } else if (data.session) {
                setReady(true)
            } else {
                setError('El enlace no es valido o ya expiro. Solicita un nuevo email de recuperacion.')
                setReady(false)
            }

            setCheckingSession(false)
        }

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!isMounted) return
            setReady(Boolean(session) || recoveryTokenRef.current !== null)
            if (session) {
                setError(null)
            }
        })

        void loadSession()

        return () => {
            isMounted = false
            subscription.unsubscribe()
        }
    }, [supabase])

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setError(null)
        setSuccess(null)

        if (!ready) {
            setError('Primero necesitas abrir el enlace que te enviamos por email.')
            return
        }

        if (password.length < 6) {
            setError('La contrasena debe tener al menos 6 caracteres')
            return
        }

        if (password !== confirmPassword) {
            setError('Las contrasenas no coinciden')
            return
        }

        setLoading(true)
        try {
            if (recoveryTokenRef.current) {
                const { error: verifyError } = await supabase.auth.verifyOtp({
                    token_hash: recoveryTokenRef.current,
                    type: 'recovery',
                })
                if (verifyError) {
                    // Sin este corte se le cambiaria la clave a la sesion que
                    // ya estuviera abierta, que puede ser de otra persona.
                    if (isAuthRateLimitError(verifyError) || verifyError.status === undefined || verifyError.status === 0 || verifyError.status >= 500) {
                        throw verifyError
                    }
                    setReady(false)
                    setError('El enlace no es valido o ya expiro. Solicita un nuevo email de recuperacion.')
                    return
                }
                recoveryTokenRef.current = null
            }

            const { error: updateError } = await supabase.auth.updateUser({ password })
            if (updateError) throw updateError

            // Si alguien mas tenia la cuenta abierta, queda afuera.
            await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined)

            setSuccess('Tu contrasena fue actualizada correctamente.')
            setPassword('')
            setConfirmPassword('')
        } catch (err: unknown) {
            setError(getAuthErrorMessage(err, 'No pudimos actualizar tu contrasena'))
        } finally {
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
                    <h1 className={styles.title}>Nueva contrasena</h1>
                    <p className={styles.subtitle}>
                        {checkingSession
                            ? 'Verificando tu enlace...'
                            : 'Define una nueva contrasena para recuperar el acceso a tu cuenta.'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className={styles.emailForm}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="new-password">Nueva contrasena</label>
                        <div className={styles.inputWrapper}>
                            <input
                                id="new-password"
                                type={showPassword ? 'text' : 'password'}
                                className={styles.input}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="••••••••"
                                autoComplete="new-password"
                                required
                                disabled={!ready || checkingSession}
                            />
                            <button
                                type="button"
                                className={styles.togglePass}
                                onClick={() => setShowPassword((current) => !current)}
                                aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label} htmlFor="confirm-password">Confirmar contrasena</label>
                        <input
                            id="confirm-password"
                            type={showPassword ? 'text' : 'password'}
                            className={styles.input}
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            required
                            disabled={!ready || checkingSession}
                        />
                    </div>

                    <button type="submit" className={styles.submitBtn} disabled={!ready || checkingSession || loading}>
                        {loading ? 'Actualizando...' : 'Guardar nueva contrasena'}
                    </button>
                </form>

                {!ready && !checkingSession ? (
                    <div className={styles.footerLink}>
                        <Link href="/auth/forgot-password" className={styles.linkAccent}>
                            Pedir un enlace nuevo
                        </Link>
                    </div>
                ) : null}

                <div className={styles.footerLink}>
                    <Link href="/login?message=password-updated" className={styles.linkAccent}>
                        Volver al inicio de sesion
                    </Link>
                </div>
            </section>
        </main>
    )
}
