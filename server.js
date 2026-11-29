'use strict';
// Orkestr portal: one Node service, zero dependencies, plain http.
// Data lives in data.json in the container. On first start it is seeded
// from seed-resources.json. Redeploy wipes the container, so the seed
// restores the radar list and votes reset - that is a known caveat.
var http = require('http');
var fs = require('fs');
var path = require('path');

var PORT = parseInt(process.env.PORT || '3000', 10);
var ROOT = __dirname;
var DATA_FILE = path.join(ROOT, 'data.json');
var SEED_FILE = path.join(ROOT, 'seed-resources.json');

function readJsonFile(file, fallback) {
  try {
    var raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  } catch (e) { return fallback; }
}

function loadData() {
  var data = readJsonFile(DATA_FILE, null);
  if (data && Array.isArray(data.resources)) {
    if (!data.votes) { data.votes = {}; }
    return data;
  }
  var seed = readJsonFile(SEED_FILE, []);
  var fresh = { resources: seed, votes: {} };
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(fresh, null, 2)); } catch (e) {}
  return fresh;
}

function saveData(data) {
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); } catch (e) {}
}

function sendJson(res, code, obj) {
  var body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

function sendFile(res, file, type) {
  try {
    var body = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': type });
    res.end(body);
  } catch (e) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('not found');
  }
}

function readBody(req, done) {
  var chunks = [];
  req.on('data', function (c) { chunks.push(c); });
  req.on('end', function () {
    var text = Buffer.concat(chunks).toString('utf8');
    var obj = {};
    try { obj = text ? JSON.parse(text) : {}; } catch (e) { obj = {}; }
    done(obj);
  });
}

function newId() {
  return 'r' + Date.now().toString(36) + Math.floor(Math.random() * 10000).toString(36);
}

var server = http.createServer(function (req, res) {
  var url = req.url || '/';
  var q = url.indexOf('?');
  var pathname = q >= 0 ? url.slice(0, q) : url;
  if (pathname === '/') { pathname = '/index.html'; }

  if (pathname === '/health') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (pathname === '/api/resources' && req.method === 'GET') {
    var data = loadData();
    sendJson(res, 200, data.resources);
    return;
  }

  if (pathname === '/api/resources/export' && req.method === 'GET') {
    var d2 = loadData();
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="resources-export.json"'
    });
    res.end(JSON.stringify(d2.resources, null, 2));
    return;
  }

  if (pathname === '/api/resources' && req.method === 'POST') {
    readBody(req, function (body) {
      var d = loadData();
      var action = body.action || 'add';
      if (action === 'add') {
        var item = body.item || {};
        if (!item.name) { sendJson(res, 400, { ok: false, error: 'name required' }); return; }
        item.id = newId();
        d.resources.push(item);
        saveData(d);
        sendJson(res, 200, { ok: true, item: item });
        return;
      }
      if (action === 'update') {
        var found = false;
        for (var i = 0; i < d.resources.length; i++) {
          if (d.resources[i].id === body.id) {
            var upd = body.item || {};
            for (var k in upd) { d.resources[i][k] = upd[k]; }
            found = true;
          }
        }
        if (!found) { sendJson(res, 404, { ok: false, error: 'not found' }); return; }
        saveData(d);
        sendJson(res, 200, { ok: true });
        return;
      }
      if (action === 'delete') {
        d.resources = d.resources.filter(function (x) { return x.id !== body.id; });
        saveData(d);
        sendJson(res, 200, { ok: true });
        return;
      }
      sendJson(res, 400, { ok: false, error: 'unknown action' });
    });
    return;
  }

  if (pathname === '/api/novel/votes' && req.method === 'GET') {
    var dv = loadData();
    sendJson(res, 200, dv.votes || {});
    return;
  }

  if (pathname === '/api/novel/vote' && req.method === 'POST') {
    readBody(req, function (body) {
      var d3 = loadData();
      var key = String(body.key || '');
      if (!key) { sendJson(res, 400, { ok: false, error: 'key required' }); return; }
      if (!d3.votes) { d3.votes = {}; }
      d3.votes[key] = (d3.votes[key] || 0) + 1;
      saveData(d3);
      sendJson(res, 200, { ok: true, votes: d3.votes });
    });
    return;
  }

  if (pathname === '/index.html') { sendFile(res, path.join(ROOT, 'index.html'), 'text/html; charset=utf-8'); return; }
  if (pathname === '/chess.js') { sendFile(res, path.join(ROOT, 'chess.js'), 'application/javascript; charset=utf-8'); return; }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('not found');
});

server.listen(PORT, function () {
  console.log('orkestr-portal listening on port ' + PORT);
});
