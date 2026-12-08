import profiles from "../data/thread-paths.json";
export function threadProfile(width=window.innerWidth){return width<=809?"phone":width>=1440?"desktop":"laptop";}
export function loadThreadProfile(name){return profiles[name];}
