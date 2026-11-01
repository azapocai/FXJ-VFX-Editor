'use strict';
// Run before switching local worktrees or importing an older editor profile.
// Reads the raw bytes (even if a current profile is incompatible with the editor).
const path=require('node:path');
const {backupLocalProfiles}=require('./profile-store.cjs');
// Optional argument: the VFX directory in another worktree that holds the real local profiles.
const targetDir=process.argv[2]?path.resolve(process.argv[2]):__dirname;
try{
  const result=backupLocalProfiles(targetDir);
  if(!result){
    console.error('没有找到 draft.local.json 或 published-config.json；未生成备份。');
    process.exitCode=2;
  }else{
    console.log('本地 VFX 参数原样备份成功：'+result.manifest);
    for(const entry of result.entries)console.log('  '+entry.name+' → '+entry.archive+'（SHA256 '+entry.sha256+'）');
    console.log('备份保存在 Git 忽略的 local-backups/ 目录；不要在切换工作树时删除该目录。');
  }
}catch(err){console.error('本地 VFX 参数备份失败：'+err.message);process.exitCode=1;}
