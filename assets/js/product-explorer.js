const productIndex = document.querySelector('.product-index');
if (productIndex) {
  const links = [...productIndex.querySelectorAll('a')];
  const showProduct = () => {
    const active = links.find(link => link.hash === location.hash)
      || links.find(link => link.getAttribute('aria-current') === 'true') || links[0];
    for (const link of links) {
      const panel = document.querySelector(link.hash);
      panel.hidden = link !== active;
      link.setAttribute('aria-current', link === active ? 'true' : 'false');
    }
  };
  showProduct();
  window.addEventListener('hashchange', showProduct);
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(history.state, '', link.hash);
      showProduct();
    });
  }
}

for (const group of document.querySelectorAll('.example-options')) {
  const choices = group.querySelectorAll('button');
  const select = active => {
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(button === active));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== active;
    }
  };
  select(choices[0]);
  for (const button of choices) button.addEventListener('click', () => select(button));
  group.classList.add('is-ready');
}
