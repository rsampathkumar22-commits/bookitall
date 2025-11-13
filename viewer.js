// public/viewer.js
async function getUser() {
  const res = await fetch('/api/userinfo');
  if (!res.ok) { window.location.href = '/login.html'; return null; }
  return await res.json();
}
async function load() {
  await getUser();
  const res = await fetch('/api/admin/list');
  const vehicles = await res.json();
  const container = document.getElementById('vehiclesList');
  container.innerHTML = '';
  vehicles.forEach((v) => {
    const div = document.createElement('div');
    div.className = 'vehicle-item';
    div.innerHTML = `<strong>[${v.mode}] ${v.route}</strong>
      <small>${v.date} • ${v.departure_time} • Seats ${v.booked_seats}/${v.total_seats}</small>`;
    container.appendChild(div);
  });
}
window.onload = load;
