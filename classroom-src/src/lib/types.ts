/** Datenmodell. Gleiche Form wie im alten Classroom, damit Backups und die Übernahme passen. */
export type Level = 'slide' | 'lesson' | 'global';
export interface Widget { id: string; type: string; x: number; y: number; w: number; h: number; z?: number; style?: string; data: any }
export type Bg =
  | { type: 'preset'; key: string }
  | { type: 'asset'; key: string; fit?: string }
  | { type: 'image'; value: string; fit?: string; color?: string }
  | { type: 'css'; value: string };
export interface Slide { id: string; name: string; bg: Bg; widgets: Widget[] }
export interface Lesson { id: string; pos: number; title: string; date: string; classId: string; lp21: string; goal: string; notes: string; widgets: Widget[]; slides: Slide[] }
export interface Chapter { id: string; pos: number; name: string; lessons: Lesson[] }
export interface Subject { id: string; pos: number; name: string; icon?: string; emoji?: string; color: string; bgAsset?: string; chapters: Chapter[] }
export interface SeatOpts { alone: boolean; flip: boolean; newNb: boolean }
export interface SchoolClass { id: string; pos: number; name: string; students: string[]; roomId?: string; seatOpts?: SeatOpts; seatRules?: { front: string; apart: string }; liveRoom?: string }
export interface Room { id: string; pos: number; name: string; pult: 'top' | 'left'; layout: string }
export interface SeatPlan { date: string; roomId: string; seats: (string | null)[]; src?: string }
export interface Prefs { fav: string[]; bgMode: 'photo' | 'ios' }
export interface State {
  subjects: Subject[]; classes: SchoolClass[]; rooms: Room[]; seatPlans: Record<string, SeatPlan[]>;
  globalWidgets: Widget[]; assets: Record<string, string>; absOv: { d: string; m: Record<string, number> }; prefs: Prefs;
}
export interface Found { S: Subject; C: Chapter; L: Lesson }
