export async function fetchEmailQuota() {
  const token = localStorage.getItem('lf_token');

  try {
    const res = await fetch('/api/emails/quota', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) return null;

    return await res.json();
  } catch (err) {
    console.error('Failed to fetch email quota:', err);
    return null;
  }
}
