export const PowerMode=Object.freeze({
  NORMAL:'NORMAL',PARTIAL_OUTAGE:'PARTIAL_OUTAGE',FULL_BLACKOUT:'FULL_BLACKOUT',REPAIRING:'REPAIRING',RESTORED:'RESTORED',
});

export const exteriorGrid='exterior';

export class PowerManager {
  constructor(zones,onChange){
    this.zones=new Set([exteriorGrid,...zones]);
    this.onChange=onChange;
    this.off=new Set();
    this.mode=PowerMode.NORMAL;
    this.revision=0;
  }
  get online(){return this.off.size===0;}
  hasPower(zone){return !this.off.has(zone);}
  publish(mode,off){
    this.mode=mode;
    this.off=off;
    this.revision++;
    this.onChange?.();
  }
  reset(snapshot,legacyPower=true){
    const known=Object.values(PowerMode).includes(snapshot?.mode);
    if(!known||!Array.isArray(snapshot.off)){
      this.publish(legacyPower?PowerMode.NORMAL:PowerMode.FULL_BLACKOUT,new Set(legacyPower?[]:this.zones));
      return;
    }
    const off=new Set(snapshot.off.filter(id=>this.zones.has(id)));
    const mode=off.size
      ?snapshot.mode===PowerMode.REPAIRING?PowerMode.REPAIRING:off.size===this.zones.size?PowerMode.FULL_BLACKOUT:PowerMode.PARTIAL_OUTAGE
      :snapshot.mode===PowerMode.RESTORED?PowerMode.RESTORED:PowerMode.NORMAL;
    this.publish(mode,off);
  }
  setZone(zone,enabled){
    if(!this.zones.has(zone)||this.hasPower(zone)===enabled)return false;
    const off=new Set(this.off);
    if(enabled)off.delete(zone);else off.add(zone);
    this.publish(!off.size?PowerMode.RESTORED:off.size===this.zones.size?PowerMode.FULL_BLACKOUT:PowerMode.PARTIAL_OUTAGE,off);
    return true;
  }
  blackout(){this.publish(PowerMode.FULL_BLACKOUT,new Set(this.zones));}
  startRepair(){
    if(this.online)return false;
    if(this.mode!==PowerMode.REPAIRING)this.publish(PowerMode.REPAIRING,this.off);
    return true;
  }
  restore(){this.publish(PowerMode.RESTORED,new Set());}
  snapshot(){return {mode:this.mode,off:[...this.off]};}
}
