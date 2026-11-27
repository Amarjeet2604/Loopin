import { getAuth } from '@clerk/express';

// Rejects the request unless a valid Clerk session is attached.
export const protect = (req, res, next) => {
  try {
    const { userId } = getAuth(req);
    // if (!userId) {
    //   return res
    //     .status(401)
    //     .json({ success: false, message: 'Not authenticated' });
    // }
    if (!userId) {
  console.log(
    `401 on ${req.method} ${req.originalUrl}: no Clerk session. Check CLERK_SECRET_KEY / CLERK_PUBLISHABLE_KEY in server/.env (must be from the same Clerk app as the client key).`
  );
  return res.status(401).json({ success: false, message: 'Not authenticated' });
}
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: error.message });
  }
};
