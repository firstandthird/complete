import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

test('CommonJS output retains shared runtime dependency references', () => {
  const registered = {};
  class HostDomodule {
    static register(name, component) {
      registered[name] = component;
    }
  }
  const dependencies = {
    domodule: HostDomodule,
    bequest: class Bequest {},
    tinybounce: fn => fn,
    domassist: {}
  };
  const loaded = [];
  const context = {
    module: { exports: {} },
    require: name => {
      loaded.push(name);
      assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);
      return dependencies[name];
    }
  };
  runInNewContext(readFileSync(new URL('../dist/complete.cjs', import.meta.url), 'utf8'), context);
  const Complete = context.module.exports;
  assert.equal(Object.getPrototypeOf(Complete.prototype), HostDomodule.prototype);
  assert.equal(registered.Complete, Complete);
  assert.deepEqual(loaded.sort(), Object.keys(dependencies).sort());
});

test('standalone bundle registers without a module loader', () => {
  const context = {
    localStorage: { getItem: () => null },
    addEventListener: () => {}
  };
  context.window = context;
  runInNewContext(readFileSync(new URL('../dist/complete.bundle.js', import.meta.url), 'utf8'), context);
  assert.equal(typeof context.Complete, 'function');
  assert.equal(context.domodules.Complete, context.Complete);
});
