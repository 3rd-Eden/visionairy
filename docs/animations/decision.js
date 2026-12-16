const verify = location.hash === '#verify';
const poses = verify ? [1, 2, 3] : [0, 1, 3];
const story = document.getElementById(verify ? 'verify' : 'fresh-session');
document.getElementById(verify ? 'fresh-session' : 'verify').hidden = true;
const yarn = document.getElementById('yarn');
const tip = document.querySelector('circle');
const length = yarn.getTotalLength();
const stops = [
  0,
  ...Array.from(story.children, function findStop(section) {
    const y = section.offsetTop + section.offsetHeight / 2 + story.offsetTop;
    for (let distance = length; distance >= 0; distance--) {
      if (yarn.getPointAtLength(distance).y <= y) return distance;
    }
    throw new Error('The thread misses ' + section.innerText);
  })
];

window.draw = function draw(seconds) {
  const index = Math.min(2, Math.floor(seconds / 3));
  const progress = Math.min(1, seconds - index * 3);
  const distance = stops[index] + (stops[index + 1] - stops[index]) * progress;
  const point = yarn.getPointAtLength(distance);
  document.getElementById('strand').setAttribute('stroke-dasharray', (100 * distance) / length + ' 101');
  tip.setAttribute('cx', point.x);
  tip.setAttribute('cy', point.y);
  Array.from(story.children).forEach((section, i) => section.classList.toggle('active', i === index));
  Array.from(document.images).forEach(function showPose(img, i) {
    img.hidden = poses[index] !== i;
  });
};
window.draw(12);
