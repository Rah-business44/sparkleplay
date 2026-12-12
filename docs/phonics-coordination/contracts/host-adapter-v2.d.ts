/** Review-only proposal. Not an implementation or a current SparklePlay API. */
export type Seat = 'player1'|'player2';
export type Role = 'learner'|'partner';
export type RoomStatus = {state:'confirmed'|'cached'|'pending'|'offline'|'error';fromCache:boolean;hasPendingWrites:boolean};
export interface PhonicsWrapperContext {
  roomId:string;myPlayerId:string;myPlayerSlot:Seat|null;
  bothPlayersJoined:boolean;roomStatus:RoomStatus;
  preferences:{sfxEnabled:boolean;musicEnabled:boolean;readAloudEnabled:boolean;calmMode:boolean;osReducedMotion:boolean};
  contentRelease:'86e06b55e038304e39fc5a53';
  assetBaseUrl:string;onGoMenu:()=>void;
}
export interface IdentityBinding {playerId:string;seat:Seat;role:Role;roleEpoch:number}
export interface IntentEnvelope {
  contractVersion:2;contentRelease:string;sessionId:string;epoch:number;
  actorId:string;roleEpoch:number;clientIncarnation:string;clientSeq:number;
  eventId:string;expectedRevision:number;opportunityId:string|null;
}
export type SemanticAction =
  | {kind:'PROPOSE_SELECTION';adventureId:string;mode:'solo'|'cooperative'|'guided'}
  | {kind:'ACCEPT_START';proposalId:string}
  | {kind:'DEMONSTRATE';practiceId:string;recordingId:string}
  | {kind:'PREPARE'|'SCOUT'|'ASSIGN_OBJECT';objectId:string;targetId:string|null}
  | {kind:'AUDIO_READY';recordingId:string;opportunityId:string}
  | {kind:'REPLAY'|'HINT'|'REFERENCE';recordingId:string;opportunityId:string|null}
  | {kind:'RESPOND';responseId:string;attemptGeneration:number}
  | {kind:'MOTOR_ACTION';objectId:string;actionId:string;logicalTimeMs:number;normalizedPoint:{x:number;y:number}|null}
  | {kind:'ADVANCE'|'CELEBRATE';milestoneId:string}
  | {kind:'PAUSE'|'RESUME'|'EXIT'};
export interface LearningReceipt {
  receiptId:string;sessionId:string;epoch:number;opportunityId:string;
  attemptGeneration:number;learnerBinding:string;
  adventureId:string;soundId:string|null;
  outcome:'independent'|'supported'|'incorrect';acceptedRevision:number;
}
export interface TeachingPlayback {
  // Preserve original recording queues/cues; a bare playAudioUrl call lacks this.
  started:Promise<{durationSeconds:number}>;
  completed:Promise<{status:'ended'|'cancelled'|'failed'}>;
  cancel():void;
}
export interface AudioFocusLease {release():void}
export interface IntegrationOnlyServices {
  commitIntent(intent:IntentEnvelope & {action:SemanticAction}):Promise<{revision:number;status:'accepted'|'duplicate'|'rejected'}>;
  applyLearnerReceiptAtomically(receipt:LearningReceipt):Promise<'applied'|'duplicate'|'pending'>;
  acquireTeachingAudioFocus():AudioFocusLease;
}
