type Session = {
  senderId: string;
  introSent: boolean;
  lastSeenAt: number;
};

const sessions = new Map<string, Session>();

export function getOrCreateSession(senderId: string): Session {
  const existing = sessions.get(senderId);
  if (existing) {
    existing.lastSeenAt = Date.now();
    return existing;
  }

  const session: Session = {
    senderId,
    introSent: false,
    lastSeenAt: Date.now()
  };
  sessions.set(senderId, session);
  return session;
}

export function markIntroSent(senderId: string): void {
  const session = getOrCreateSession(senderId);
  session.introSent = true;
}
