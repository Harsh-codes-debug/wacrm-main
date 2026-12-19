import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const SUPABASE_AUTH_FETCH_TIMEOUT_MS = 4000

const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeoutSignal = AbortSignal.timeout(SUPABASE_AUTH_FETCH_TIMEOUT_MS)
  const signal = init?.signal
    ? AbortSignal.any([init.signal, timeoutSignal])
    : timeoutSignal
  return fetch(input, { ...init, signal })
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Static/utility routes that never require Supabase session validation.
  if (
    pathname === '/icon' ||
    pathname === '/api/demo/enter' ||
    pathname === '/api/demo/exit'
  ) {
    return NextResponse.next({ request })
  }

  // Isolated client Demo Mode only lets the UI shell render fictional
  // browser-local sample data when explicitly enabled by env var.
  // API routes remain strictly authenticated regardless of this cookie.
  // Returning early avoids stalling every page transition on Supabase
  // auth lookups when running an offline demo or when Supabase is paused.
  const isDemoPreview =
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true' &&
    request.cookies.get('elcolonia_demo')?.value === '1'
  if (
    isDemoPreview &&
    !pathname.startsWith('/api/') &&
    pathname !== '/login' &&
    pathname !== '/signup' &&
    pathname !== '/forgot-password'
  ) {
    return NextResponse.next({ request })
  }

  // When Supabase env vars are not configured (e.g., standalone Client Demo
  // deployment), skip Supabase auth checks so /login and Demo Mode never crash
  // with HTTP 500. Protected pages still redirect to /login unless the user
  // enters Demo Mode explicitly via POST /api/demo/enter.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!supabaseUrl || !supabaseAnonKey) {
    const protectedPathsNoDb = [
      '/dashboard', '/inbox', '/customers', '/contacts', '/orders',
      '/products', '/abandoned-carts', '/campaigns', '/pipelines',
      '/broadcasts', '/automations', '/templates', '/flows', '/agents',
      '/analytics', '/integrations', '/team', '/notifications', '/settings',
    ]
    if (!isDemoPreview && protectedPathsNoDb.some(path => pathname.startsWith(path))) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }
    if (
      (pathname.startsWith('/api/whatsapp/') && !pathname.includes('/webhook')) ||
      (pathname.startsWith('/api/woocommerce/') && !pathname.includes('/webhook')) ||
      ((pathname === '/api/workflows' || pathname.startsWith('/api/workflows/')) &&
        !pathname.includes('/webhook/') &&
        pathname !== '/api/workflows/cron') ||
      pathname.startsWith('/api/integrations')
    ) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      global: {
        fetch: fetchWithTimeout,
      },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  let user = null
  let raceTimer: ReturnType<typeof setTimeout> | undefined
  try {
    const authResult = await Promise.race([
      supabase.auth.getUser(),
      new Promise<never>((_, reject) => {
        raceTimer = setTimeout(
          () => reject(new Error('Supabase auth check timed out')),
          2500,
        )
      }),
    ])
    user = authResult.data.user
  } catch {
    // Network timeout or paused Supabase project — treat as unauthenticated
    // so /login and protected routes respond promptly instead of stalling 26s+.
    user = null
  } finally {
    if (raceTimer) clearTimeout(raceTimer)
  }

  const withRefreshedCookies = <T extends NextResponse>(response: T): T => {
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie)
    })
    return response
  }

  // Auth pages - redirect verified signed-in users to dashboard (or invite).
  // Unverified sessions stay allowed on auth pages so they can switch accounts
  // or continue with Google instead of looping.
  const isVerifiedUser = Boolean(user && user.email_confirmed_at)
  if (isVerifiedUser && (
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password'
  )) {
    const url = request.nextUrl.clone()
    const inviteToken = request.nextUrl.searchParams.get('invite')
    if (
      inviteToken &&
      (pathname === '/login' || pathname === '/signup')
    ) {
      url.pathname = `/join/${encodeURIComponent(inviteToken)}`
      url.search = ''
    } else {
      url.pathname = '/dashboard'
      url.search = ''
    }
    return withRefreshedCookies(NextResponse.redirect(url))
  }

  // Protected pages - redirect to login if not authenticated.
  // Every top-level route under src/app/(dashboard)/ belongs here —
  // middleware.test.ts reads that directory and fails on a missing one.
  const protectedPaths = [
    '/dashboard',
    '/inbox',
    '/customers',
    '/contacts',
    '/orders',
    '/products',
    '/abandoned-carts',
    '/campaigns',
    '/pipelines',
    '/broadcasts',
    '/automations',
    '/templates',
    '/flows',
    '/agents',
    '/analytics',
    '/integrations',
    '/team',
    '/notifications',
    '/settings',
  ]
  if (!user && !isDemoPreview && protectedPaths.some(path => pathname.startsWith(path))) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return withRefreshedCookies(NextResponse.redirect(url))
  }

  // Block unverified email accounts from protected CRM pages.
  if (
    user &&
    !user.email_confirmed_at &&
    !isDemoPreview &&
    protectedPaths.some(path => pathname.startsWith(path))
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/verify-email'
    url.search = user.email ? `?email=${encodeURIComponent(user.email)}` : ''
    return withRefreshedCookies(NextResponse.redirect(url))
  }

  // API routes that need auth (not webhooks)
  if (!user && pathname.startsWith('/api/whatsapp/') &&
      !pathname.includes('/webhook')) {
    return withRefreshedCookies(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    )
  }
  if (
    user &&
    !user.email_confirmed_at &&
    pathname.startsWith('/api/whatsapp/') &&
    !pathname.includes('/webhook')
  ) {
    return withRefreshedCookies(
      NextResponse.json(
        { error: 'Please verify your email address before accessing this resource.' },
        { status: 403 },
      )
    )
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
