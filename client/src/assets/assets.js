// Small shared helpers for images.

// Inline SVG avatar (first letter of the name) used when a user has no profile picture.
export const avatarFor = (user) => {
  if (user?.profile_picture) return user.profile_picture;
  const letter = (user?.full_name || user?.username || '?')[0].toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#6366f1"/><text x="50%" y="54%" font-family="Arial" font-size="64" fill="#fff" text-anchor="middle" dominant-baseline="middle">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const logo = '/logo.svg';
