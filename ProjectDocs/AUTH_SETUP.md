# Authentication Setup Guide

## Quick Setup for Demo

### 1. Disable Email Verification (Required for Demo)

For a 4-hour demo, email verification is unnecessary friction.

**Steps to disable:**
1. Go to: https://supabase.com/dashboard/project/shenjwmlucrkfwnwsqdz
2. Click **Authentication** → **Providers** (left sidebar)
3. Click **Email** provider
4. Scroll to **"Confirm email"**
5. **Uncheck** "Enable email confirmations"
6. Click **Save**

This allows users to sign up and immediately access the app without email verification.

---

## Auth Configuration

### Current Setup
- **Method:** Email/Password
- **Email Verification:** Disabled (for demo ease)
- **Session Management:** Cookie-based via @supabase/ssr
- **Protected Routes:** All routes except /, /login, /signup
- **Redirect Logic:**
  - Unauthenticated → /login
  - Authenticated on auth pages → /leads

### Security Notes

For production deployment, consider:
- Enable email verification
- Add password strength requirements (currently 6+ chars)
- Add rate limiting on signup endpoint
- Consider magic link auth for better UX
- Add OAuth providers (Google, GitHub) for enterprise SSO

---

## Testing Auth Flow

1. **Sign up:** http://localhost:3000/signup
   - Email: test@example.com
   - Password: password123
   - Should immediately redirect to /leads

2. **Log out:** Click "Log out" in sidebar

3. **Log in:** http://localhost:3000/login
   - Use same credentials
   - Should redirect to /leads

4. **Protected Routes:** Try accessing /leads without login
   - Should redirect to /login

---

## Troubleshooting

### "Email not confirmed"
**Cause:** Email verification is still enabled in Supabase  
**Solution:** Follow steps above to disable email confirmations

### "Invalid login credentials"
**Cause:** Email not found or wrong password  
**Solution:** Sign up first, or reset password in Supabase dashboard

### Redirect loop
**Cause:** Middleware configuration issue  
**Solution:** Check `src/middleware.ts` - public routes should be ["/", "/login", "/signup"]

---

**Status:** Ready for demo use (no email verification required)
