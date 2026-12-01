const COLORS = ['#7c3aed', '#2563eb', '#db2777', '#ea580c', '#16a34a', '#0891b2'];

export default function Avatar({ id, name, size = 26 }: { id: string; name: string; size?: number }) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  return (
    <span className="avatar" title={name} style={{ width: size, height: size, fontSize: size * 0.4, background: COLORS[h % COLORS.length] }}>
      {initials}
    </span>
  );
}
