
import React, { useState } from 'react';
import { Cat, FeedingPoint, Zone, Member } from '../types';
import { storage } from '../services/storage';
import { 
  Search, MapPin, Map, Cat as CatIcon, X, Save, 
  Plus, Pencil, Settings, ChevronRight, CheckCircle, AlertCircle, Users, Smartphone, Clock, Calendar, MessageCircle, Database
} from 'lucide-react';

interface AdminDashboardProps {
  cats: Cat[];
  points: FeedingPoint[];
  zones: Zone[];
  members: Member[];
  onUpdateCat: (cat: Cat) => void;
  onAddCat: (cat: Cat) => void;
  onUpdatePoint: (point: FeedingPoint) => void;
  onAddPoint: (point: FeedingPoint) => void;
  onUpdateZone: (zone: Zone) => void;
  onAddZone: (zone: Zone) => void;
  onUpdateMember: (member: Member) => void;
  onAddMember: (member: Member) => void;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  cats, points, zones, members,
  onUpdateCat, onAddCat,
  onUpdatePoint, onAddPoint,
  onUpdateZone, onAddZone,
  onUpdateMember, onAddMember,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'cats' | 'points' | 'zones' | 'members'>('cats');
  const [searchTerm, setSearchTerm] = useState('');
  
  // -- Edit States --
  const [editingCat, setEditingCat] = useState<Cat | null>(null);
  const [editingPoint, setEditingPoint] = useState<FeedingPoint | null>(null);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  
  // -- Coordinate Input State for Point Editing --
  const [coordInput, setCoordInput] = useState('');
  const [coordError, setCoordError] = useState('');

  // --- Filtering Logic ---
  const filteredCats = cats.filter(cat => 
    cat.name.includes(searchTerm) || cat.features.includes(searchTerm)
  );

  const filteredPoints = points.filter(point => 
    point.name.includes(searchTerm) || 
    zones.find(z => z.id === point.zoneId)?.name.includes(searchTerm)
  );

  const filteredMembers = members.filter(member => 
    member.name.includes(searchTerm) || member.contactMethod.includes(searchTerm)
  );

  // --- Helpers ---
  const getZoneName = (zoneId: string) => zones.find(z => z.id === zoneId)?.name || '不明';
  const getPointName = (pointId: string) => points.find(p => p.id === pointId)?.name || '不明';

  const isExpired = (dateString: string) => {
    return new Date(dateString) < new Date();
  };

  // --- Coordinate Parser (Reused logic) ---
  const parseCoordinates = (input: string) => {
    setCoordError('');
    const trimmed = input.trim();
    if (!trimmed) return null;

    // DMS Format
    const dmsRegex = /(\d+)°(\d+)'([\d.]+)"([NSEW])/gi;
    const matches = [...trimmed.matchAll(dmsRegex)];
    if (matches.length >= 2) {
      try {
        const parseDMS = (m: RegExpMatchArray) => {
          let val = parseFloat(m[1]) + parseFloat(m[2]) / 60 + parseFloat(m[3]) / 3600;
          if (m[4].toUpperCase() === 'S' || m[4].toUpperCase() === 'W') val *= -1;
          return val;
        };
        return { lat: parseDMS(matches[0]), lng: parseDMS(matches[1]) };
      } catch (e) { console.error(e); }
    }

    // Decimal Format
    const parts = trimmed.split(/[,/\s\u3000]+/).filter(p => p !== '');
    if (parts.length >= 2) {
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
    }

    setCoordError('座標形式が無効です');
    return null;
  };

  // --- Handlers ---

  const handleForceSeed = async () => {
    if (window.confirm("警告: クラウド上の現在のデータが初期デモデータで上書きされる可能性があります。\n\n実行しますか？")) {
      await storage.seedDatabase(true);
      window.location.reload();
    }
  };

  const handleSaveCat = () => {
    if (!editingCat) return;
    const exists = cats.find(c => c.id === editingCat.id);
    if (exists) {
      onUpdateCat(editingCat);
    } else {
      onAddCat(editingCat);
    }
    setEditingCat(null);
  };

  const handleSavePoint = () => {
    if (!editingPoint) return;
    
    let lat = editingPoint.lat;
    let lng = editingPoint.lng;

    if (coordInput) {
      const coords = parseCoordinates(coordInput);
      if (coords) {
        lat = coords.lat;
        lng = coords.lng;
      } else if (coordInput.trim() !== '') {
        return; 
      }
    }

    const pointToSave = { ...editingPoint, lat, lng };
    const exists = points.find(p => p.id === editingPoint.id);
    
    if (exists) {
      onUpdatePoint(pointToSave);
    } else {
      onAddPoint(pointToSave);
    }
    setEditingPoint(null);
  };

  const handleSaveZone = () => {
    if (!editingZone) return;
    const exists = zones.find(z => z.id === editingZone.id);
    if (exists) {
      onUpdateZone(editingZone);
    } else {
      onAddZone(editingZone);
    }
    setEditingZone(null);
  };

  const handleSaveMember = () => {
    if (!editingMember) return;
    const exists = members.find(m => m.id === editingMember.id);
    if (exists) {
      onUpdateMember(editingMember);
    } else {
      onAddMember(editingMember);
    }
    setEditingMember(null);
  };

  const startAddCat = () => {
    setEditingCat({
      id: `cat-${Date.now()}`,
      name: '',
      features: '',
      imageUrl: 'https://placehold.co/400x400?text=No+Image',
      zoneId: zones[0]?.id || '',
      pointId: points[0]?.id || '',
      status: 'healthy'
    });
  };

  const startAddPoint = () => {
    setEditingPoint({
      id: `point-${Date.now()}`,
      name: '',
      zoneId: zones[0]?.id || ''
    });
    setCoordInput('');
  };

  const startAddMember = () => {
    setEditingMember({
      id: `user-${Date.now()}`,
      name: '',
      role: 'general',
      phoneModel: '',
      availableHours: '',
      membershipExpiry: new Date().toISOString().split('T')[0],
      contactMethod: ''
    });
  };

  const startEditPoint = (point: FeedingPoint) => {
    setEditingPoint({ ...point });
    setCoordInput(point.lat && point.lng ? `${point.lat}, ${point.lng}` : '');
  };

  return (
    <div className="fixed inset-0 bg-gray-100 z-50 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gray-900 text-white p-4 shadow-md flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <Settings className="text-orange-400" />
          <h1 className="text-xl font-bold">管理ダッシュボード</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleForceSeed}
            className="bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2"
            title="クラウド上のデータを初期データでリセット"
          >
            <Database size={16} /> デモデータ復元
          </button>
          <button 
            onClick={onClose} 
            className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
          >
            通常画面に戻る
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Navigation */}
        <div className="w-20 md:w-64 bg-gray-800 flex-shrink-0 flex flex-col items-center md:items-stretch py-4 gap-2">
          {[
            { id: 'members', label: '会員管理', icon: Users },
            { id: 'cats', label: 'ネコ管理', icon: CatIcon },
            { id: 'points', label: '拠点管理', icon: MapPin },
            { id: 'zones', label: '区画管理', icon: Map },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`
                w-full p-4 md:px-6 flex flex-col md:flex-row items-center md:gap-4 transition-all
                ${activeTab === tab.id 
                  ? 'bg-orange-600 text-white' 
                  : 'text-gray-400 hover:bg-gray-700 hover:text-white'}
              `}
            >
              <tab.icon size={24} />
              <span className="text-xs md:text-sm font-bold mt-1 md:mt-0">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          
          {/* Toolbar */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold text-gray-800">
              {activeTab === 'cats' && '登録ネコ一覧'}
              {activeTab === 'points' && '餌やり拠点一覧'}
              {activeTab === 'zones' && '区画エリア一覧'}
              {activeTab === 'members' && 'アプリ会員(活動員)一覧'}
            </h2>
            
            <div className="flex gap-3 w-full md:w-auto">
              {activeTab !== 'zones' && (
                <div className="relative flex-1 md:w-64">
                  <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="検索..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}
              <button 
                onClick={() => {
                  if (activeTab === 'cats') startAddCat();
                  else if (activeTab === 'points') startAddPoint();
                  else if (activeTab === 'members') startAddMember();
                  else setEditingZone({id: `zone-${Date.now()}`, name: '', description: ''});
                }}
                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm whitespace-nowrap"
              >
                <Plus size={18} /> 新規追加
              </button>
            </div>
          </div>

          {/* --- CATS VIEW --- */}
          {activeTab === 'cats' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCats.map(cat => (
                <div key={cat.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 flex gap-4 hover:border-orange-300 transition-colors">
                  <img src={cat.imageUrl} alt={cat.name} className="w-20 h-20 rounded-lg object-cover bg-gray-100" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-gray-800 truncate">{cat.name}</h3>
                      <button 
                        onClick={() => setEditingCat({...cat})}
                        className="text-gray-400 hover:text-orange-500 p-1"
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {getZoneName(points.find(p => p.id === cat.pointId)?.zoneId || '')} / {getPointName(cat.pointId)}
                    </p>
                    <p className="text-xs text-gray-400 mt-2 truncate">{cat.features}</p>
                    <div className={`mt-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                      cat.status === 'healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {cat.status === 'healthy' ? '健康' : '要観察'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* --- POINTS VIEW --- */}
          {activeTab === 'points' && (
             <div className="space-y-6">
               {zones.map(zone => {
                 const zonePoints = filteredPoints.filter(p => p.zoneId === zone.id);
                 if (zonePoints.length === 0) return null;
                 return (
                   <div key={zone.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 font-bold text-gray-700 flex justify-between">
                        <span>{zone.name}</span>
                        <span className="text-xs bg-white px-2 py-1 rounded border text-gray-500">{zonePoints.length}箇所</span>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {zonePoints.map(point => (
                          <div key={point.id} className="p-4 flex items-center justify-between hover:bg-orange-50 transition-colors group">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-gray-800">{point.name}</h4>
                                {point.lat && point.lng ? (
                                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded flex items-center gap-1">
                                    <CheckCircle size={10} /> 座標設定済
                                  </span>
                                ) : (
                                  <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded flex items-center gap-1">
                                    <AlertCircle size={10} /> 未設定
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-400 mt-1 font-mono">
                                {point.lat && point.lng ? `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}` : '---'}
                              </p>
                            </div>
                            <button 
                              onClick={() => startEditPoint(point)}
                              className="p-2 text-gray-300 hover:text-orange-500 hover:bg-white rounded-full transition-all"
                            >
                              <Pencil size={18} />
                            </button>
                          </div>
                        ))}
                      </div>
                   </div>
                 );
               })}
             </div>
          )}

          {/* --- ZONES VIEW --- */}
          {activeTab === 'zones' && (
            <div className="grid grid-cols-1 gap-4">
              {zones.map(zone => (
                <div key={zone.id} className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 flex justify-between items-center">
                   <div>
                     <h3 className="font-bold text-lg text-gray-800">{zone.name}</h3>
                     <p className="text-gray-500 text-sm mt-1">{zone.description}</p>
                     <p className="text-xs text-gray-400 mt-2">
                       所属スポット: {points.filter(p => p.zoneId === zone.id).length}箇所
                     </p>
                   </div>
                   <button 
                     onClick={() => setEditingZone({...zone})}
                     className="px-4 py-2 border border-gray-300 rounded-lg text-gray-600 font-bold hover:bg-gray-50"
                   >
                     編集
                   </button>
                </div>
              ))}
            </div>
          )}

          {/* --- MEMBERS VIEW --- */}
          {activeTab === 'members' && (
            <div className="grid grid-cols-1 gap-4">
              {filteredMembers.map(member => (
                <div key={member.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 flex gap-4 hover:border-orange-300 transition-colors items-center">
                  <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-gray-400">
                    <Users size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-800">{member.name}</h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${member.role === 'admin' ? 'bg-gray-800 text-white' : 'bg-blue-100 text-blue-800'}`}>
                          {member.role === 'admin' ? '管理者' : '活動員'}
                        </span>
                      </div>
                      <button 
                        onClick={() => setEditingMember({...member})}
                        className="text-gray-400 hover:text-orange-500 p-1"
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                    
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Smartphone size={12} className="text-gray-400" />
                        <span className="truncate">{member.phoneModel || '機種不明'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                         <MessageCircle size={12} className="text-gray-400" />
                         <span className="truncate">{member.contactMethod || '連絡先不明'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={12} className="text-gray-400" />
                        <span className="truncate">{member.availableHours || '時間未設定'}</span>
                      </div>
                      <div className={`flex items-center gap-1 ${isExpired(member.membershipExpiry) ? 'text-red-500 font-bold' : ''}`}>
                        <Calendar size={12} className={isExpired(member.membershipExpiry) ? 'text-red-500' : 'text-gray-400'} />
                        <span>有効期限: {member.membershipExpiry} {isExpired(member.membershipExpiry) && '(期限切れ)'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>

      {/* --- MODALS --- */}

      {/* Edit Cat Modal */}
      {editingCat && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">ネコ情報を編集</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500">名前</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg font-bold" 
                  value={editingCat.name}
                  onChange={e => setEditingCat({...editingCat, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-xs font-bold text-gray-500">所属区画</label>
                    <select 
                      className="w-full p-3 bg-gray-50 border rounded-lg text-sm"
                      value={editingCat.zoneId}
                      onChange={e => {
                        const newZoneId = e.target.value;
                        const validPoints = points.filter(p => p.zoneId === newZoneId);
                        setEditingCat({
                          ...editingCat, 
                          zoneId: newZoneId, 
                          pointId: validPoints[0]?.id || '' 
                        });
                      }}
                    >
                      {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="text-xs font-bold text-gray-500">所属スポット</label>
                    <select 
                      className="w-full p-3 bg-gray-50 border rounded-lg text-sm"
                      value={editingCat.pointId}
                      onChange={e => setEditingCat({...editingCat, pointId: e.target.value})}
                    >
                      {points.filter(p => p.zoneId === editingCat.zoneId).map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                 </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">特徴</label>
                <textarea 
                  className="w-full p-3 bg-gray-50 border rounded-lg text-sm" 
                  rows={3}
                  value={editingCat.features}
                  onChange={e => setEditingCat({...editingCat, features: e.target.value})}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">写真URL (またはBase64)</label>
                 <div className="flex gap-2">
                   <img src={editingCat.imageUrl} className="w-12 h-12 rounded bg-gray-200 object-cover" alt="preview" />
                   <input 
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => setEditingCat({...editingCat, imageUrl: reader.result as string});
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="text-xs py-2"
                   />
                 </div>
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <button onClick={() => setEditingCat(null)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg">キャンセル</button>
                <button onClick={handleSaveCat} className="px-6 py-2 bg-orange-500 text-white font-bold rounded-lg hover:bg-orange-600">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Point Modal */}
      {editingPoint && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-bold mb-4">拠点情報を編集</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500">拠点名</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg font-bold" 
                  value={editingPoint.name}
                  onChange={e => setEditingPoint({...editingPoint, name: e.target.value})}
                />
              </div>
              <div>
                 <label className="text-xs font-bold text-gray-500">所属区画</label>
                 <select 
                   className="w-full p-3 bg-gray-50 border rounded-lg"
                   value={editingPoint.zoneId}
                   onChange={e => setEditingPoint({...editingPoint, zoneId: e.target.value})}
                 >
                   {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                 </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">座標 (DMS または 10進数)</label>
                <textarea 
                  className="w-full p-3 bg-gray-50 border rounded-lg font-mono text-sm"
                  rows={3}
                  value={coordInput}
                  onChange={e => {
                    setCoordInput(e.target.value);
                    setCoordError('');
                  }}
                  placeholder={`例: 31°54'17.2"N 131°27'52.0"E`}
                />
                {coordError && <p className="text-xs text-red-500 mt-1">{coordError}</p>}
              </div>

              <div className="flex gap-2 justify-end pt-4">
                <button onClick={() => setEditingPoint(null)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg">キャンセル</button>
                <button onClick={handleSavePoint} className="px-6 py-2 bg-orange-500 text-white font-bold rounded-lg hover:bg-orange-600">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Zone Modal */}
      {editingZone && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-bold mb-4">区画情報を編集</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500">区画名</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg font-bold" 
                  value={editingZone.name}
                  onChange={e => setEditingZone({...editingZone, name: e.target.value})}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">説明</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg" 
                  value={editingZone.description}
                  onChange={e => setEditingZone({...editingZone, description: e.target.value})}
                />
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <button onClick={() => setEditingZone(null)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg">キャンセル</button>
                <button onClick={handleSaveZone} className="px-6 py-2 bg-orange-500 text-white font-bold rounded-lg hover:bg-orange-600">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-lg font-bold mb-4">会員情報を編集</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500">氏名</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg font-bold" 
                  value={editingMember.name}
                  onChange={e => setEditingMember({...editingMember, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="text-xs font-bold text-gray-500">役割</label>
                   <select 
                     className="w-full p-3 bg-gray-50 border rounded-lg"
                     value={editingMember.role}
                     onChange={e => setEditingMember({...editingMember, role: e.target.value as any})}
                   >
                     <option value="general">活動員</option>
                     <option value="admin">管理者</option>
                   </select>
                </div>
                <div>
                   <label className="text-xs font-bold text-gray-500">活動員証期限</label>
                   <input 
                     type="date"
                     className="w-full p-3 bg-gray-50 border rounded-lg"
                     value={editingMember.membershipExpiry}
                     onChange={e => setEditingMember({...editingMember, membershipExpiry: e.target.value})}
                   />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">スマホ機種</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg" 
                  value={editingMember.phoneModel}
                  onChange={e => setEditingMember({...editingMember, phoneModel: e.target.value})}
                  placeholder="例: iPhone 15"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">活動可能時間</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg" 
                  value={editingMember.availableHours}
                  onChange={e => setEditingMember({...editingMember, availableHours: e.target.value})}
                  placeholder="例: 土日のみ"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">連絡手段</label>
                <input 
                  className="w-full p-3 bg-gray-50 border rounded-lg" 
                  value={editingMember.contactMethod}
                  onChange={e => setEditingMember({...editingMember, contactMethod: e.target.value})}
                  placeholder="例: LINE ID: xxx"
                />
              </div>

              <div className="flex gap-2 justify-end pt-4">
                <button onClick={() => setEditingMember(null)} className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg">キャンセル</button>
                <button onClick={handleSaveMember} className="px-6 py-2 bg-orange-500 text-white font-bold rounded-lg hover:bg-orange-600">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
