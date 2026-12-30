"use client";
import {createContext, useContext, useEffect, useState} from "react";

// A tab owns only one active attempt. Never store credentials or the player profile.
export const draftKey = "prom:mission:3";
export const DraftContext = createContext("");
export function readPart<T>(name:string, fallback:T): T {
  try {
    const raw=sessionStorage.getItem(name);
    if(raw===null)return fallback;
    const value=JSON.parse(raw);
    if(fallback!==null && (value===null || typeof value!==typeof fallback || Array.isArray(value)!==Array.isArray(fallback)))return fallback;
    return value;
  } catch { return fallback; }
}
export function writePart(name:string, data:unknown) {
  try {sessionStorage.setItem(name,JSON.stringify(data));return true}
  catch {return false}
}
export function clearDraft() {
  try {
    for(let i=sessionStorage.length-1;i>=0;i--){
      const name=sessionStorage.key(i);
      if(name===draftKey || name?.startsWith(draftKey+":"))sessionStorage.removeItem(name);
    }
  } catch { /* Memory-only training still works. */ }
}
export function usePart<T>(name:string, initial:T|(()=>T)){
  const prefix=useContext(DraftContext);
  const [value,setValue]=useState<T>(()=>{
    const fallback=typeof initial==="function" ? (initial as ()=>T)() : initial;
    return prefix ? readPart(prefix+name,fallback) : fallback;
  });
  useEffect(()=>{if(prefix)writePart(prefix+name,value)},[prefix,name,value]);
  return [value,setValue] as const;
}
