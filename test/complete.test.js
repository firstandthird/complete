import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import Complete from '../dist/complete.js';
import Domodule from 'domodule';

let instance;
let fixture;
const setup = (attributes = '') => {
  fixture?.remove();
  fixture = document.createElement('div');
  document.body.appendChild(fixture);
  fixture.innerHTML = `
    <div data-module="Complete" data-module-endpoint="/autocomplete.json?q=\${term}"
      data-module-delay="10" data-module-highlight-class="complete-selected" ${attributes}>
      <input aria-label="Search" data-name="input" data-action="search" data-action-type="input">
      <input type="hidden" data-name="value">
      <div data-name="resultsContainer"></div>
    </div>`;
  [instance] = Complete.discover(fixture);
  return instance;
};
const search = async (term = 'test') => {
  await userEvent.fill(instance.els.input, term);
  await expect.poll(() => instance.els.resultsContainer.querySelectorAll('li').length).toBe(3);
};

beforeEach(() => setup());
afterEach(async () => {
  // Flush the real debounce timer before removing the fixture or restoring spies.
  await new Promise(resolve => setTimeout(resolve, 30));
  vi.restoreAllMocks();
  fixture.remove();
  window.domorefs = {};
});

describe('Complete in Chromium', () => {
  it('shares the host Domodule dependency in the published ES module', () => {
    expect(instance).toBeInstanceOf(Domodule);
    expect(window.domodules.Complete).toBe(Complete);
  });

  it('discovers the module and renders results from a real HTTP request', async () => {
    await search();
    const first = instance.els.resultsContainer.querySelector('li');
    expect(first.textContent).toBe('Test 1');
    expect(first.dataset.action).toBe('select');
    expect(first.dataset.actionValue).toBe('test1');
  });

  it('selects by pointer and emits a bubbling change event', async () => {
    await search();
    const listener = vi.fn();
    instance.el.addEventListener('change', listener);
    await userEvent.click(instance.els.resultsContainer.querySelector('li'));
    expect(instance.els.input.value).toBe('Test 1');
    expect(instance.els.value.value).toBe('test1');
    expect(instance.els.resultsContainer.innerHTML).toBe('');
    expect(listener).toHaveBeenCalledOnce();
    expect(listener.mock.calls[0][0].detail).toEqual({ value: 'test1', name: 'Test 1' });
  });

  it('navigates with arrow keys, clamps the index, and selects with Enter', async () => {
    await search();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const items = instance.els.resultsContainer.querySelectorAll('li');
    expect(items[0].classList.contains('complete-selected')).toBe(false);
    expect(items[1].classList.contains('complete-selected')).toBe(true);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(instance.currentIndex).toBe(2);
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(items[0].classList.contains('complete-selected')).toBe(true);
    await userEvent.keyboard('{Enter}');
    expect(instance.els.value.value).toBe('test1');
    expect(items[0].classList.contains('complete-selected')).toBe(false);
  });

  it('selects the first result by default in strict mode', async () => {
    await search();
    await userEvent.keyboard('{Enter}');
    expect(instance.els.value.value).toBe('test1');
  });

  it('preserves free text in non-strict mode', async () => {
    setup('data-module-strict="false"');
    await search('custom');
    await userEvent.keyboard('{Enter}');
    expect(instance.els.input.value).toBe('custom');
    expect(instance.els.value.value).toBe('custom');
  });

  it('decodes special characters when selecting', async () => {
    await search();
    await userEvent.click(instance.els.resultsContainer.querySelectorAll('li')[2]);
    expect(instance.els.input.value).toBe('Some & Company');
    expect(instance.els.value.value).toBe('some-value');
  });

  it('escapes untrusted result labels and attribute values', () => {
    instance.render([{ name: '<img src=x onerror=alert(1)>', value: '"><script>alert(1)</script>' }]);
    const item = instance.els.resultsContainer.querySelector('li');
    expect(item.textContent).toBe('<img src=x onerror=alert(1)>');
    expect(item.dataset.actionValue).toBe('"><script>alert(1)</script>');
    expect(item.children).toHaveLength(0);
  });

  it('escapes the optional list class without creating attributes or elements', () => {
    instance.listClass = 'results" onclick="alert(1)"><img src=x>';
    instance.render(['safe']);
    const list = instance.els.resultsContainer.querySelector('ul');
    expect(list.getAttribute('class')).toBe(instance.listClass);
    expect(list.hasAttribute('onclick')).toBe(false);
    expect(list.querySelector('img')).toBeNull();
  });

  it('supports string results and an absent hidden value input', () => {
    delete instance.els.value;
    instance.render(['Hello']);
    instance.els.resultsContainer.querySelector('li').click();
    expect(instance.els.input.value).toBe('Hello');
  });

  it('ignores invalid result payloads', () => {
    expect(instance.render({ error: true })).toBe(false);
    expect(instance.els.resultsContainer.innerHTML).toBe('');
  });

  it('does not throw on empty-result keyboard selection', () => {
    instance.render([]);
    for (const keyCode of [38, 40, 13]) {
      const preventDefault = vi.fn();
      expect(() => instance.keydown({ keyCode, preventDefault })).not.toThrow();
      expect(preventDefault).toHaveBeenCalledOnce();
    }
  });

  it('does not intercept unrelated keys', () => {
    const preventDefault = vi.fn();
    instance.keydown({ keyCode: 65, preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('debounces searches and URL-encodes the trimmed term', async () => {
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('[]'));
    instance.search({ value: 'first' }, null, {});
    instance.search({ value: ' a&b /? ' }, null, {});
    await expect.poll(() => request.mock.calls.length).toBe(1);
    expect(request.mock.calls[0][0]).toBe('/autocomplete.json?q=a%26b%20%2F%3F');
  });

  it('supports action endpoint and list class overrides', async () => {
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(['Result']));
    instance.search({ value: 'query' }, null, { endpoint: '/other?q=${term}', listClass: 'custom' });
    await expect.poll(() => instance.els.resultsContainer.querySelector('ul')?.className).toBe('custom');
    expect(request).toHaveBeenCalledExactlyOnceWith('/other?q=query');
    expect(instance.els.resultsContainer.querySelector('ul').className).toBe('custom');
  });

  it.each([400, 404, 500])('ignores HTTP %i responses even with valid result JSON', async status => {
    const response = Response.json(['Unexpected'], { status });
    const json = vi.spyOn(response, 'json');
    const log = vi.spyOn(instance, 'log');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
    instance.render(['Existing']);
    instance.currentIndex = 0;
    instance.endpoint = '/autocomplete.json?q=${term}';
    instance.term = 'query';
    const render = vi.spyOn(instance, 'render');

    await Complete.prototype.fetch.call(instance);

    expect(json).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith(new Error(`Autocomplete request failed: HTTP ${status}`));
    expect(render).not.toHaveBeenCalled();
    expect(instance.currentIndex).toBe(0);
    expect(instance.els.resultsContainer.textContent).toBe('Existing');
  });

  it.each(['network error', 'invalid JSON'])('handles %s without rendering or rejecting', async failure => {
    const request = vi.spyOn(globalThis, 'fetch');
    const log = vi.spyOn(instance, 'log');
    const error = new TypeError('offline');
    if (failure === 'network error') {
      request.mockRejectedValue(error);
    } else {
      request.mockResolvedValue(new Response('not JSON'));
    }
    instance.render(['Existing']);
    instance.currentIndex = 0;
    instance.endpoint = '/autocomplete.json?q=${term}';
    instance.term = 'query';
    const render = vi.spyOn(instance, 'render');

    await expect(Complete.prototype.fetch.call(instance)).resolves.toBeUndefined();

    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0][0]).toBeInstanceOf(failure === 'network error' ? TypeError : SyntaxError);
    if (failure === 'network error') {
      expect(log).toHaveBeenCalledWith(error);
    }

    expect(render).not.toHaveBeenCalled();
    expect(instance.currentIndex).toBe(0);
    expect(instance.els.resultsContainer.textContent).toBe('Existing');
  });

  it('suppresses native change events but allows selection events', () => {
    const listener = vi.fn();
    instance.el.addEventListener('change', listener);
    instance.els.input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(listener).not.toHaveBeenCalled();
    instance.updateValue({ value: 'id', name: 'Name' });
    expect(listener).toHaveBeenCalledOnce();
  });
});
