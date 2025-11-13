// public/editor.js
async function getUser() {
  const res = await fetch('/api/userinfo');
  if (!res.ok) { window.location.href = '/login.html'; return null; }
  return await res.json();
}
async function load() {
  const user = await getUser();
  if (!user) return;
  const res = await fetch('/api/admin/list');
  const vehicles = await res.json();
  const container = document.getElementById('vehiclesList');
  container.innerHTML = '';
  vehicles.forEach((v, idx) => {
    const div = document.createElement('div');
    div.className = 'vehicle-item';
    div.innerHTML = `<strong>[${v.mode}] ${v.route}</strong>
      <small>${v.date} • ${v.departure_time} • Seats ${v.booked_seats}/${v.total_seats}</small>`;
    // allow edit for editors
    if (user.role === 'editor' || user.role === 'admin') {
      const editBtn = document.createElement('button');
      editBtn.innerText = 'Edit';
      editBtn.onclick = () => {
        // reuse admin's edit popup by redirecting to /dashboard (admin page handles editing nicely)
        window.location.href = '/dashboard';
      };
      div.appendChild(editBtn);
    }
    container.appendChild(div);
  });
}
window.onload = load;
