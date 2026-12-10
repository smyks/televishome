const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Running bento clock scrolling digit tests...');
const web = path.join(__dirname, '../tv-home/web');
const bentoCss = fs.readFileSync(path.join(web, 'bento.css'), 'utf8');
const bentoJs = fs.readFileSync(path.join(web, 'bento.js'), 'utf8');

// 1. Verify CSS rules
assert(bentoCss.includes('.bento-digit {'), 'bento.css contains .bento-digit definition');
assert(bentoCss.includes('.bento-digit-val {'), 'bento.css contains .bento-digit-val definition');
assert(bentoCss.includes('.bento-digit-val.bento-digit-next {'), 'bento.css contains .bento-digit-next definition');
assert(bentoCss.includes('.bento-digit.rolling > .bento-digit-val:not(.bento-digit-next)'), 'bento.css contains rolling exit transition');
assert(bentoCss.includes('.bento-digit.rolling > .bento-digit-val.bento-digit-next'), 'bento.css contains rolling entry transition');
assert(bentoCss.includes('.bento-colon {'), 'bento.css contains .bento-colon definition');

// 2. Verify JS methods
assert(bentoJs.includes('function rollDigit(slot, newChar)'), 'bento.js contains rollDigit');
assert(bentoJs.includes('function updateTimeDigits(elTime, timeStr, amChar)'), 'bento.js contains updateTimeDigits');

// 3. Functional Simulation of DOM Logic
class MockElement {
  constructor(tag, className = '') {
    this.tagName = tag.toUpperCase();
    this.className = className;
    this.classList = {
      _classes: new Set(className ? className.split(' ') : []),
      add: (c) => this.classList._classes.add(c),
      remove: (c) => this.classList._classes.delete(c),
      contains: (c) => this.classList._classes.has(c)
    };
    this.attributes = {};
    this.children = [];
    this.parentNode = null;
    this.innerHTMLText = '';
    this.textContent = '';
    this.eventListeners = {};
  }
  setAttribute(k, v) { this.attributes[k] = v; }
  getAttribute(k) { return this.attributes[k]; }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) {
      this.children.splice(idx, 1);
      child.parentNode = null;
    }
  }
  addEventListener(evt, fn) {
    if (!this.eventListeners[evt]) this.eventListeners[evt] = [];
    this.eventListeners[evt].push(fn);
  }
  removeEventListener(evt, fn) {
    if (!this.eventListeners[evt]) return;
    this.eventListeners[evt] = this.eventListeners[evt].filter(f => f !== fn);
  }
  querySelectorAll(sel) {
    const res = [];
    const check = (node) => {
      for (const ch of node.children) {
        const cls = ch.className.split(' ');
        if (sel.includes('.bento-digit') && cls.includes('bento-digit')) res.push(ch);
        else if (sel.includes('.bento-colon') && cls.includes('bento-colon')) res.push(ch);
        else if (sel.includes('.bento-digit-val') && cls.includes('bento-digit-val')) res.push(ch);
        check(ch);
      }
    };
    check(this);
    return res;
  }
  querySelector(sel) {
    const all = this.querySelectorAll(sel);
    return all[0] || null;
  }
  get innerHTML() { return this.innerHTMLText; }
  set innerHTML(html) {
    this.innerHTMLText = html;
    this.children = [];
    const digitRe = /<span class="bento-digit" data-val="([^"]+)">[\s\S]*?<\/span><\/span>/g;
    let m;
    while ((m = digitRe.exec(html)) !== null) {
      const el = new MockElement('span', 'bento-digit');
      el.setAttribute('data-val', m[1]);
      const innerVal = new MockElement('span', 'bento-digit-val');
      innerVal.textContent = m[1];
      el.appendChild(innerVal);
      this.appendChild(el);
    }
    if (html.includes('<span class="bento-colon">:</span>')) {
      const colon = new MockElement('span', 'bento-colon');
      colon.textContent = ':';
      this.children.splice(2, 0, colon);
    }
  }
}

// Instantiate mock container
const elTime = new MockElement('div', 'bento-time');

// Extract the two functions from bentoJs to run directly
const vm = require('vm');
const sandbox = {
  document: {
    createElement: (tag) => new MockElement(tag)
  },
  setTimeout: setTimeout,
  clearTimeout: clearTimeout
};
vm.createContext(sandbox);
vm.runInContext(bentoJs.slice(bentoJs.indexOf('function rollDigit'), bentoJs.indexOf('function updateAmbientStage')), sandbox);

// Test initial setup
sandbox.updateTimeDigits(elTime, '08:42', 'P');
assert.strictEqual(elTime.children.length >= 5, true, 'Digits and colon rendered');
const slots = elTime.querySelectorAll('.bento-digit');
assert.strictEqual(slots.length, 4, '4 digit slots for HH:MM');
assert.strictEqual(slots[3].getAttribute('data-val'), '2', 'Last digit is 2');

// Test update with 1 digit change (08:42 -> 08:43)
sandbox.updateTimeDigits(elTime, '08:43', 'P');
assert.strictEqual(slots[3].getAttribute('data-val'), '3', 'Last digit data-val updated to 3');
assert.strictEqual(slots[3].classList.contains('rolling'), true, 'Last digit has rolling class');
const vals = slots[3].querySelectorAll('.bento-digit-val');
assert.strictEqual(vals.length, 2, '2 digit values (exiting and entering) present during rolling');
assert.strictEqual(slots[0].classList.contains('rolling'), false, 'Unchanged hour digit did not roll');

console.log('All bento clock scrolling digit tests passed successfully.');
