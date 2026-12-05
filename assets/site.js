document.querySelectorAll('.theme-toggle').forEach(function(b){
  function label(){var d=document.documentElement.dataset.theme==='dark';b.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode');b.title=b.getAttribute('aria-label');document.querySelector('meta[name=theme-color]').content=d?'#121212':'#FAF7F2';}
  label();
  b.addEventListener('click',function(){var n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem('theme',n)}catch(e){};label();});
});
