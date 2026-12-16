const filters = document.querySelector('#filters');
const search = filters.querySelector('input');
const topic = filters.querySelector('select');
function filter() {
  let count = 0;
  const terms = search.value.toLowerCase().trim().split(/\s+/);
  for (const section of document.querySelectorAll('.bibliography section')) {
    const match = !topic.value || topic.value === section.querySelector('h2').textContent;
    const before = count;
    for (const item of section.querySelectorAll('article')) {
      item.hidden = !match || !terms.every(term => item.textContent.toLowerCase().includes(term));
      if (!item.hidden) count++;
    }
    section.hidden = before === count;
  }
  filters.querySelector('output').textContent = count ? count + (count === 1 ? ' work' : ' works') : 'No matches';
}
filters.addEventListener('input', filter);
filters.hidden = false;
filter();
