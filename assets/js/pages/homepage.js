function toggleMenu(){
  const nav=document.getElementById('navlinks');
  const btn=document.querySelector('.menu-btn');
  nav.classList.toggle('open');
  btn.setAttribute('aria-expanded',nav.classList.contains('open'));
}
function closeMenu(){
  document.getElementById('navlinks').classList.remove('open');
  document.querySelector('.menu-btn').setAttribute('aria-expanded','false');
}
document.getElementById('year').textContent=new Date().getFullYear();
