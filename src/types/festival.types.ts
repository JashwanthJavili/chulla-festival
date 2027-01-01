/** The event document itself. */
export interface Festival {
  /** Manual switch. Registration also closes by itself when every slot is full. */
  registrationOpen: boolean;
  nextSlotNumber: number;
  nextChullaNumber: number;
  /** Numbers left behind by a removed slot. A new slot takes these first. */
  unusedChullaNumbers: number[];
  updatedAt: Date;
}
