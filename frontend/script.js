
const API = '/api';

const token = () => localStorage.getItem('token');

const user = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token()) {
    headers.Authorization = 'Bearer ' + token();
  }

  const res = await fetch(API + path, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({
    message: 'Unexpected server response'
  }));

  if (!res.ok) {
    throw new Error(data.message || 'Request failed');
  }

  return data;
}

function setupNav() {
  const n = document.getElementById('nav');
  if (!n) return;

  const u = user();

  n.innerHTML = u
    ? `<a href="dashboard.html">Dashboard</a>
       <a href="report.html">Report item</a>
       <button id="logout">Logout (${esc(u.name)})</button>`
    : `<a href="login.html">Login</a>
       <a href="register.html">Register</a>`;

  document.getElementById('logout')?.addEventListener('click', () => {
    localStorage.clear();
    location.href = '/';
  });
}

// Added showDelete option
function itemCard(x, showClaim = false, showDelete = false) {
  return `
    <article class="item" data-item-id="${esc(x._id)}">
      ${x.imageUrl
        ? `<img src="${esc(x.imageUrl)}" alt="${esc(x.itemName)}">`
        : ''
      }

      <span class="tag">
        ${esc(x.type)} · ${esc(x.status)}
      </span>

      <h3>${esc(x.itemName)}</h3>
      <p>${esc(x.category)} — ${esc(x.location)}</p>
      <p>${esc(x.description)}</p>
      <small>${new Date(x.date).toLocaleDateString()}</small>

      ${showClaim && token() && x.status === 'open'
        ? `<p>
             <button class="btn claim" data-id="${esc(x._id)}">
               Submit claim
             </button>
           </p>`
        : ''
      }

      ${showDelete
        ? `<p>
             <button class="btn delete-listing" data-id="${esc(x._id)}">
               Delete Listing
             </button>
           </p>`
        : ''
      }
    </article>
  `;
}

async function loadItems() {
  const box = document.getElementById('items');
  if (!box) return;

  try {
    const data = await request('/items');

    const render = arr => {
      box.innerHTML = arr.length
        ? arr.map(x => itemCard(x, true)).join('')
        : '<p>No items reported yet.</p>';
    };

    render(data.items);

    document.getElementById('search')?.addEventListener('input', e => {
      const q = e.target.value.toLowerCase();

      render(data.items.filter(x =>
        [x.itemName, x.category, x.location]
          .join(' ')
          .toLowerCase()
          .includes(q)
      ));
    });

    box.addEventListener('click', async e => {
      const b = e.target.closest('.claim');
      if (!b) return;

      if (!token()) {
        location.href = 'login.html';
        return;
      }

      const description = prompt(
        'Describe a detail that proves this item belongs to you:'
      );

      if (!description) return;

      try {
        await request('/claims', {
          method: 'POST',
          body: JSON.stringify({
            itemId: b.dataset.id,
            description
          })
        });

        alert('Claim submitted. Check your dashboard for updates.');
      } catch (err) {
        alert(err.message);
      }
    });

  } catch (e) {
    box.textContent = e.message;
  }
}

async function init() {
  setupNav();
  loadItems();

  const msg = document.getElementById('message');

  document.getElementById('registerForm')?.addEventListener('submit', async e => {
    e.preventDefault();

    const f = Object.fromEntries(new FormData(e.target));

    try {
      const d = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(f)
      });

      localStorage.setItem('token', d.token);
      localStorage.setItem('user', JSON.stringify(d.user));

      location.href = 'dashboard.html';
    } catch (x) {
      msg.textContent = x.message;
    }
  });

  document.getElementById('loginForm')?.addEventListener('submit', async e => {
    e.preventDefault();

    const f = Object.fromEntries(new FormData(e.target));

    try {
      const d = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(f)
      });

      localStorage.setItem('token', d.token);
      localStorage.setItem('user', JSON.stringify(d.user));

      location.href = 'dashboard.html';
    } catch (x) {
      msg.textContent = x.message;
    }
  });

  document.getElementById('reportForm')?.addEventListener('submit', async e => {
    e.preventDefault();

    try {
      await request('/items', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
      });

      msg.textContent = 'Item reported successfully!';
      e.target.reset();
    } catch (x) {
      msg.textContent = x.message;
    }
  });

  if (document.getElementById('myItems')) {
    if (!token()) {
      location.href = 'login.html';
      return;
    }

    try {
      const [itemsData, claimsData] = await Promise.all([
        request('/items/mine'),
        request('/claims/mine')
      ]);

      const itemsBox = document.getElementById('myItems');
      const myClaimsBox = document.getElementById('myClaims');
      const reviewBox = document.getElementById('claimsToReview');

      // Show Delete Listing button on the user's own listings
      itemsBox.innerHTML = itemsData.items.length
        ? itemsData.items.map(x => itemCard(x, false, true)).join('')
        : '<p>You have not reported any items.</p>';

      // Delete listing handler
      itemsBox.addEventListener('click', async e => {
        const b = e.target.closest('.delete-listing');
        if (!b) return;

        const confirmed = confirm(
          'Are you sure you want to delete this listing? This cannot be undone.'
        );

        if (!confirmed) return;

        b.disabled = true;
        b.textContent = 'Deleting...';

        try {
          await request('/items/' + encodeURIComponent(b.dataset.id), {
            method: 'DELETE'
          });

          b.closest('.item')?.remove();

          if (!itemsBox.querySelector('.item')) {
            itemsBox.innerHTML = '<p>You have not reported any items.</p>';
          }

          alert('Listing deleted successfully!');
        } catch (err) {
          alert(err.message);
          b.disabled = false;
          b.textContent = 'Delete Listing';
        }
      });

      myClaimsBox.innerHTML = claimsData.myClaims.length
        ? claimsData.myClaims.map(x => `
            <article class="item">
              <span class="tag">${esc(x.status)}</span>
              <h3>${esc(x.itemId?.itemName || 'Item')}</h3>
              <p>${esc(x.description)}</p>
              <p>
                <small>
                  Item status: ${esc(x.itemId?.status || 'unknown')}
                </small>
              </p>
            </article>
          `).join('')
        : '<p>You have not submitted any claims.</p>';

      reviewBox.innerHTML = claimsData.claimsToReview.length
        ? claimsData.claimsToReview.map(x => `
            <article class="item">
              <span class="tag">${esc(x.status)}</span>
              <h3>${esc(x.itemId?.itemName || 'Item')}</h3>
              <p>
                <strong>Claimant:</strong>
                ${esc(x.claimantId?.name || 'Student')}
                (${esc(x.claimantId?.email || '')})
              </p>
              <p>${esc(x.description)}</p>

              ${x.status === 'pending'
                ? `<div class="actions">
                     <button class="btn approve" data-id="${esc(x._id)}">
                       Approve
                     </button>
                     <button class="btn reject" data-id="${esc(x._id)}">
                       Reject
                     </button>
                   </div>`
                : ''
              }
            </article>
          `).join('')
        : '<p>No claims to review yet.</p>';

      reviewBox.addEventListener('click', async e => {
        const b = e.target.closest('.approve, .reject');
        if (!b) return;

        const status = b.classList.contains('approve')
          ? 'approved'
          : 'rejected';

        if (!confirm(`Are you sure you want to ${status} this claim?`)) {
          return;
        }

        b.disabled = true;

        try {
          await request('/claims/' + b.dataset.id + '/status', {
            method: 'PATCH',
            body: JSON.stringify({ status })
          });

          location.reload();
        } catch (err) {
          msg.textContent = err.message;
          b.disabled = false;
        }
      });

    } catch (x) {
      msg.textContent = x.message;
    }
  }
}

document.addEventListener('DOMContentLoaded', init);
