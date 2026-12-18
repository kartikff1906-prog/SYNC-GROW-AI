import React from 'react';
import {Composition, Sequence, useCurrentFrame, interpolate, Easing} from 'remotion';

const defaults = [
  {headline:'Make your next idea useful', body:'A clear promise earns attention. A practical demonstration earns trust.', seconds:5, accent:'#8b7cff'},
  {headline:'Show the workflow', body:'Break the process into small steps people can actually follow.', seconds:5, accent:'#43c9c4'},
  {headline:'Verify before you publish', body:'Check product details, dates and claims against reliable sources.', seconds:5, accent:'#ffb86b'}
];
const SceneCard = ({scene, index}) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame,[0,12,135,150],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.ease});
  const lift = interpolate(frame,[0,18],[44,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.out(Easing.cubic)});
  return <div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'center',padding:100,boxSizing:'border-box',background:'radial-gradient(circle at 76% 20%, #392b70 0%, #11172d 45%, #070a13 100%)',color:'#fff',fontFamily:'Arial, sans-serif',opacity:fade}}>
    <div style={{fontSize:26,letterSpacing:7,color:'#75e6ef',fontWeight:800}}>SYNC GROW AI</div>
    <div style={{height:8,width:160,background:scene.accent||'#8b7cff',borderRadius:8,marginTop:52}} />
    <div style={{fontSize:82,lineHeight:1.05,fontWeight:900,marginTop:48,letterSpacing:-3,transform:`translateY(${lift}px)`}}>{scene.headline}</div>
    <div style={{fontSize:34,color:'#c4c9e8',marginTop:36,lineHeight:1.35}}>{scene.body}</div>
    <div style={{position:'absolute',bottom:95,left:100,right:100,display:'flex',justifyContent:'space-between',fontSize:22,color:'#a8b4d9'}}><span>CREATOR TECH · ORIGINAL CONTENT</span><span>{String(index+1).padStart(2,'0')}</span></div>
  </div>;
};
const StoryboardReel = ({scenes=defaults}) => {
  let offset=0;
  return <>{scenes.map((scene,index)=>{const duration=Math.max(3,Math.min(9,Number(scene.seconds)||5))*30;const from=offset;offset+=duration;return <Sequence key={`${index}-${scene.headline}`} from={from} durationInFrames={duration}><SceneCard scene={scene} index={index}/></Sequence>;})}</>;
};
const CreatorReel = ({title='Your next creator breakthrough',subtitle='AI tools • Creator workflows • Growth tips'}) => <div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'center',padding:110,boxSizing:'border-box',background:'radial-gradient(circle at 70% 20%, #38256e 0%, #10152d 44%, #070a13 100%)',color:'#fff',fontFamily:'Arial, sans-serif'}}><div style={{fontSize:28,letterSpacing:8,color:'#74e6ef',fontWeight:800}}>SYNC GROW AI</div><div style={{height:8,width:170,background:'linear-gradient(90deg,#ff694f,#d92caf)',borderRadius:8,marginTop:50}}/><div style={{fontSize:94,lineHeight:1.04,fontWeight:900,marginTop:48,letterSpacing:-4}}>{title}</div><div style={{fontSize:36,color:'#c4c9e8',marginTop:38,lineHeight:1.35}}>{subtitle}</div><div style={{position:'absolute',bottom:110,left:110,fontSize:24,color:'#a8b4d9'}}>FOLLOW FOR PRACTICAL CREATOR TECH</div></div>;
export const Root = () => <>
  <Composition id="CreatorReel" component={CreatorReel} durationInFrames={450} fps={30} width={1080} height={1920} defaultProps={{title:'Your next creator breakthrough',subtitle:'AI tools • Creator workflows • Growth tips'}} />
  <Composition id="StoryboardReel" component={StoryboardReel} durationInFrames={450} fps={30} width={1080} height={1920} defaultProps={{scenes:defaults}} />
</>;
