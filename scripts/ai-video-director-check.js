'use strict';
const assert=require('assert');
const Director=require('../src/ai-video-director');
(async()=>{
  await assert.rejects(()=>Director.createDirectorPlan({brief:{topic:'Test'}}),/OpenAI API key/);
  const previous=global.fetch;
  global.fetch=async(url,opts)=>{
    assert(String(url).includes('/chat/completions'));
    const body=JSON.parse(opts.body);
    assert.equal(body.response_format.type,'json_object');
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({
      directorRationale:'A clear visual progression.',
      narrativeArc:'Hook, explain, close.',
      visualStyle:'Documentary editorial.',
      colorDirection:'Natural neutral tones.',
      soundscape:'Clear narration with restrained ambience.',
      scenes:[
        {purpose:'hook',narration:'Start with the problem.',visualConcept:'A creator facing a cluttered editing timeline.',shotType:'Close-up',cameraMovement:'Slow push-in',brollSearchQuery:'creator editing video timeline',onScreenText:'The problem',motionGraphic:'Highlight the key phrase',transition:'Cut',soundDesign:'Soft impact',editPace:'Fast',seconds:4},
        {purpose:'explain',narration:'Show the process.',visualConcept:'Hands arranging clips on a timeline.',shotType:'Over shoulder',cameraMovement:'Static',brollSearchQuery:'hands editing video timeline',onScreenText:'Step by step',motionGraphic:'Simple labels',transition:'Match cut',soundDesign:'Low ambience',editPace:'Moderate',seconds:8},
        {purpose:'closing',narration:'End with the takeaway.',visualConcept:'Finished video preview on screen.',shotType:'Wide',cameraMovement:'Gentle pull back',brollSearchQuery:'finished video creator screen',onScreenText:'Make it clear',motionGraphic:'Minimal underline',transition:'Cut',soundDesign:'Music resolve',editPace:'Slow',seconds:4}
      ],
      qualityRisks:['Review factual claims.'],factualChecks:['Check all named tools.'],editDecisionNotes:['Avoid filler footage.']
    })}}]})};
  };
  try {
    const result=await Director.createDirectorPlan({apiKey:'test-key',model:'gpt-4o-mini',brief:{topic:'How to edit a clear video',script:'Start with the problem. Show the process. End with the takeaway.',durationSeconds:30,language:'English'}});
    assert.equal(result.scenes.length,3);
    assert.equal(result.scenes[0].id,'scene-001');
    assert.equal(result.scenes[0].startSeconds,0);
    assert.equal(Math.round((result.scenes[2].startSeconds+result.scenes[2].durationSeconds)*100)/100,30);
    assert.equal(result.director.rationale,'A clear visual progression.');
    assert.equal(result.scenes[1].brollSearchQuery,'hands editing video timeline');
  } finally { global.fetch=previous; }
  const fs=require('fs');
  const main=fs.readFileSync('src/main.js','utf8');
  const preload=fs.readFileSync('src/preload.js','utf8');
  const renderer=fs.readFileSync('src/renderer.js','utf8');
  assert(main.includes("secureHandle('video-project:direct'") && main.includes('AIVideoDirector.createDirectorPlan'));
  assert(preload.includes('directVideoProject:') && preload.includes("'video-project:direct'"));
  assert(renderer.includes('runAIVideoDirector') && renderer.includes('AI Director · Scene-by-scene production plan'));
  console.log('AI Video Director API contract, validation, timing and UI/IPC wiring checks passed.');
})().catch(e=>{console.error(e);process.exit(1)});
