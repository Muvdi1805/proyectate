const fs = require('fs');
const kiwi = require('kiwi-schema');

const schemaBuf = fs.readFileSync('tmp/uncompressed_raw_16.bin');
const schema = kiwi.decodeBinarySchema(schemaBuf);
const compiled = kiwi.compileSchema(schema);
const data = fs.readFileSync('tmp/decompressed_figma_data.bin');
const doc = compiled.decodeMessage(data);

const nodesById = new Map();
const childrenByParent = new Map();

doc.nodeChanges.forEach(n => {
  if (n.guid) {
    const key = n.guid.sessionID + ':' + n.guid.localID;
    nodesById.set(key, n);
    if (n.parentIndex && n.parentIndex.guid) {
      const pKey = n.parentIndex.guid.sessionID + ':' + n.parentIndex.guid.localID;
      if (!childrenByParent.has(pKey)) childrenByParent.set(pKey, []);
      childrenByParent.get(pKey).push(n);
    }
  }
});

function getAllTexts(node) {
  let texts = [];
  // In figma, text can be in n.characters or n.textData
  if (node.characters) {
    texts.push(node.characters);
  }
  const key = node.guid.sessionID + ':' + node.guid.localID;
  const children = childrenByParent.get(key) || [];
  for (const child of children) {
    texts = texts.concat(getAllTexts(child));
  }
  return texts;
}

function getInteractions(node) {
  let interactions = [];
  if (node.reactions) {
    node.reactions.forEach(r => {
      interactions.push(r);
    });
  }
  if (node.prototypeDevice || node.prototypeInteractions) {
    interactions.push({ proto: node.prototypeInteractions });
  }
  const key = node.guid.sessionID + ':' + node.guid.localID;
  const children = childrenByParent.get(key) || [];
  for (const child of children) {
    interactions = interactions.concat(getInteractions(child));
  }
  return interactions;
}

const canvas = doc.nodeChanges.find(n => n.type === 'CANVAS' && n.name === 'Page 1');
const screens = (childrenByParent.get(canvas.guid.sessionID + ':' + canvas.guid.localID) || [])
  .filter(n => n.type === 'FRAME');

console.log(`Found ${screens.length} screens.`);

const screenSummaries = [];

screens.forEach((screen, idx) => {
  const texts = getAllTexts(screen);
  const interactions = getInteractions(screen);
  const uniqueTexts = Array.from(new Set(texts.map(t => t.trim()).filter(Boolean)));
  screenSummaries.push({
    index: idx + 1,
    guid: screen.guid,
    name: screen.name,
    size: screen.size,
    texts: uniqueTexts,
    interactionsCount: interactions.length,
    interactions
  });
});

fs.writeFileSync('tmp/screens_summary.json', JSON.stringify(screenSummaries, null, 2));

screenSummaries.forEach(s => {
  console.log(`\n=================== SCREEN #${s.index} ===================`);
  console.log(`Size: ${s.size ? s.size.x + 'x' + s.size.y : '?'}`);
  console.log(`Texts (${s.texts.length}):`);
  console.log(s.texts.slice(0, 15).join(' | '));
  if (s.texts.length > 15) {
    console.log('... more: ' + s.texts.slice(15, 30).join(' | '));
  }
  if (s.interactions.length > 0) {
    console.log(`Interactions (${s.interactions.length}):`, JSON.stringify(s.interactions).slice(0, 300));
  }
});
