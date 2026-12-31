/**
 * Integration boundary for the UI/UX prototype. No external SDK or service is
 * loaded. All adapter outputs below come from the local MediNav simulator.
 * Real implementations must supply a position / pose or routes in this contract
 * and report provenance; do not feed duplicated sensor observations into fusion.
 */
export const SDK_CATALOG = [
 {id:'indooratlas',name:'IndoorAtlas',role:'Định vị trong nhà · tầng và hướng',platform:'Native iOS/Android; React Native, Flutter, Cordova',requires:'API key, sơ đồ đã căn chỉnh, khảo sát tín hiệu và hiệu chuẩn tại công trình.',docs:'https://www.indooratlas.com/solutions/indooratlas-positioning-sdk/'},
 {id:'mapsindoors',name:'MapsIndoors',role:'Tuyến đường ngoài trời → trong nhà',platform:'Web SDK; iOS/Android',requires:'Solution/API key, bản đồ và routing graph đã nhập, Mapbox hoặc Google Maps. Blue dot cần Position Provider.',docs:'https://docs.mapsindoors.com/sdks-and-frameworks/web/directions-and-routing/directions',extra:'https://docs.mapsindoors.com/sdks-and-frameworks/web/other-guides/user-positioning'},
 {id:'arcore',name:'Google ARCore Geospatial',role:'Pose địa lý / VPS ngoài trời',platform:'Android, iOS, Unity, Unreal; không có Geospatial SDK trực tiếp cho mobile web',requires:'Thiết bị tương thích, Google Cloud ARCore API, camera và khu vực có GPS/VPS phù hợp; không tự xác định tầng trong công trình.',docs:'https://developers.google.com/ar/develop/geospatial'}
];

/** @typedef {{floor:string|null,x:number|null,y:number|null,z:number|null,heading:number|null,source:string,simulation:boolean}} PositionSample */
/** @typedef {{outside:Array,inside:Array,source:string,simulation:boolean}} RouteSample */
export class MockIndoorAtlasAdapter {
 getPosition({ev,res,levels}) {
  if(ev.kind==='outdoor')return null;
  const p=res.lastPoint?.snapped||res.lastPoint,level=levels.find(l=>l.id===res.floor);
  return {floor:res.floor||null,x:res.floor?p?.x??null:null,y:res.floor?p?.y??null:null,z:level?.z??null,heading:null,quality:res.status,source:'MediNav local fusion (mock IndoorAtlas)',simulation:true};
 }
}
export class MockMapsIndoorsAdapter {
 getRoute({outdoor,route,origin}) {return route?{outside:origin==='outdoor'?outdoor.points:[],inside:route,source:'MediNav local routing (mock MapsIndoors)',simulation:true}:null}
}
export class MockARCoreAdapter {
 getPose({ev,scenario}) {
  // Only illustrate hand-off/alignment outside. Never fabricate GPS coordinates
  // or claim real Google VPS coverage. Camera scenario in lab is the opt-in.
  if(ev.kind!=='outdoor'||scenario!=='normal')return null;
  return {localX:ev.p.x,localY:ev.p.y,latitude:null,longitude:null,heading:null,source:'MediNav sample (mock ARCore)',simulation:true};
 }
}
const indooratlas=new MockIndoorAtlasAdapter(),mapsindoors=new MockMapsIndoorsAdapter(),arcore=new MockARCoreAdapter();
export function sdkStates(context,enabled=new Set(SDK_CATALOG.map(x=>x.id))){
 const position=enabled.has('indooratlas')?indooratlas.getPosition(context):null;
 const route=enabled.has('mapsindoors')?mapsindoors.getRoute(context):null;
 const pose=enabled.has('arcore')?arcore.getPose(context):null;
 return [
  {id:'indooratlas',state:!enabled.has('indooratlas')?'Tắt mô phỏng':position?'Có kết quả mẫu':'Chờ vào công trình',output:position?(position.floor?('Tầng '+position.floor+(position.z==null?'':' · z '+position.z.toFixed(1)+' m')):'Chưa xác định tầng'):'Không dùng để xác định vị trí ngoài trời.'},
  {id:'mapsindoors',state:!enabled.has('mapsindoors')?'Tắt mô phỏng':route?'Có tuyến mẫu':'Chưa có tuyến',output:route?((route.outside.length?'Tuyến ngoài trời + ':'')+route.inside.length+' cạnh indoor; dùng routing graph nội bộ'):'MediNav vẫn dùng bộ định tuyến nội bộ.'},
  {id:'arcore',state:!enabled.has('arcore')?'Tắt mô phỏng':pose?'Có pose mẫu':context.ev.kind==='outdoor'?'Chờ camera/VPS':'Không dùng trong nhà',output:pose?'Pose cục bộ minh họa; chưa có tọa độ WGS84 hay VPS thật.':context.ev.kind==='outdoor'?'Chỉ minh họa khi chọn tình huống có camera trong Lab.':'Trong nhà dùng MediNav VPS và các nguồn indoor.'}
 ];
}
