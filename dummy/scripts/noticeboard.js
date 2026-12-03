const message = document.getElementById('full-message');
const toggle = document.getElementById('toggle-message');

toggle.addEventListener('click', () => {
  message.classList.toggle('hidden'); 
  if (message.classList.contains('hidden')) {
    toggle.textContent = 'Show more';
  } else {
    toggle.textContent = 'Show less';
  }
});
