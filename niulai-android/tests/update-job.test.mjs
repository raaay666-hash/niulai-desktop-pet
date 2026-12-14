import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sut = join(root, 'app/src/main/java/art/niulai/android/UpdateJobService.java');

test('native update job registers once, skips denied permission, and retries transient failures only while enabled', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'niulai-update-job-'));
  try {
    const sources = {
      'android/content/Context.java': `package android.content;
        import android.app.job.JobScheduler;
        public class Context {
          public static final int MODE_PRIVATE=0;
          public final JobScheduler jobs=new JobScheduler();
          public boolean enabled=true, permission=true;
          public <T> T getSystemService(Class<T> cls) {return cls.cast(jobs);}
          public Prefs getSharedPreferences(String k,int m) {return new Prefs();}
          public class Prefs {public boolean getBoolean(String k,boolean d){return enabled;}}
        }`,
      'android/content/ComponentName.java': `package android.content;
        public class ComponentName {public ComponentName(Context c,Class<?> k){}}`,
      'android/app/job/JobParameters.java': `package android.app.job;
        public class JobParameters {
          private final int id; public JobParameters(){this(0x4e02);}
          public JobParameters(int id){this.id=id;} public int getJobId(){return id;}
        }`,
      'android/app/job/JobInfo.java': `package android.app.job;
        import android.content.ComponentName;
        public class JobInfo {
          public static final int NETWORK_TYPE_ANY=1,BACKOFF_POLICY_EXPONENTIAL=1;
          public long period,backoff; public boolean persisted; public int network,policy;
          public static class Builder {
            JobInfo j=new JobInfo();
            public Builder(int id,ComponentName c){}
            public Builder setRequiredNetworkType(int n){j.network=n;return this;}
            public Builder setPeriodic(long p){j.period=p;return this;}
            public Builder setPersisted(boolean p){j.persisted=p;return this;}
            public Builder setBackoffCriteria(long b,int p){j.backoff=b;j.policy=p;return this;}
            public JobInfo build(){return j;}
          }
        }`,
      'android/app/job/JobScheduler.java': `package android.app.job;
        public class JobScheduler {
          public static final int RESULT_SUCCESS=1; public int starts, cancels;
          public JobInfo pending; public boolean reject;
          public JobInfo getPendingJob(int id){return pending;}
          public void cancel(int id){pending=null;cancels++;}
          public int schedule(JobInfo j){
            if(reject) throw new IllegalStateException("blocked");
            pending=j;starts++;return RESULT_SUCCESS;
          }
        }`,
      'android/app/job/JobService.java': `package android.app.job;
        import android.content.Context;
        public abstract class JobService extends Context {
          public int finishes; public JobParameters completed; public boolean retry;
          public abstract boolean onStartJob(JobParameters p);
          public abstract boolean onStopJob(JobParameters p);
          public void jobFinished(JobParameters p,boolean r){completed=p;retry=r;finishes++;}
          public void onDestroy(){}
        }`,
      'android/util/Log.java': `package android.util;
        public class Log {public static int w(String t,String s){return 0;}
          public static int w(String t,String s,Throwable e){return 0;}}`,
      'art/niulai/android/AlertChannel.java': `package art.niulai.android;
        import android.content.Context;
        enum AlertChannel {UPDATES; boolean enabled(Context c){return c.permission;}}`,
      'art/niulai/android/UpdateChecker.java': `package art.niulai.android;
        import android.content.Context;
        class UpdateChecker {
          static final long CHECK_INTERVAL=21600000L; static UpdateChecker last;
          interface CheckFinished{void complete(boolean retry);}
          CheckFinished completion; boolean closed;
          UpdateChecker(Context c,Runnable r){last=this;}
          void check(boolean manual,CheckFinished f){if(manual)throw new AssertionError();completion=f;}
          void close(){closed=true;}
          void finish(boolean retry){completion.complete(retry);}
        }`,
      'art/niulai/android/UpdateJobHarness.java': `package art.niulai.android;
        import android.app.job.*;
        public class UpdateJobHarness {
          static void check(boolean p,String why){if(!p)throw new AssertionError(why);}
          public static void main(String[] args){
            UpdateJobService s=new UpdateJobService();
            s.jobs.reject=true; UpdateJobService.sync(s);
            check(s.jobs.pending==null,"scheduler rejection must not crash or look installed");
            s.jobs.reject=false; s.permission=false;
            UpdateJobService.sync(s); UpdateJobService.sync(s);
            check(s.jobs.starts==1,"only one persisted registration while permission is blocked");
            check(s.jobs.pending.persisted && s.jobs.pending.period==21600000L &&
              s.jobs.pending.network==JobInfo.NETWORK_TYPE_ANY && s.jobs.pending.backoff==300000L &&
              s.jobs.pending.policy==JobInfo.BACKOFF_POLICY_EXPONENTIAL,"period, network and retry policy");
            JobParameters old=new JobParameters(), newer=new JobParameters();
            check(!s.onStartJob(old),"permission blocked means no checker");
            s.permission=true; check(s.onStartJob(old),"permission restored");
            UpdateChecker first=UpdateChecker.last;
            check(s.onStopJob(new JobParameters()) && first.closed,"system stop with different parameter object closes the current checker");
            check(s.onStartJob(newer),"schedule next check");
            UpdateChecker second=UpdateChecker.last;
            check(!s.onStopJob(new JobParameters(99)) && !second.closed,"another job ID leaves the current run intact");
            first.finish(true);
            check(s.finishes==0 && !second.closed,"stale callback leaves newer run intact");
            second.finish(true);
            check(s.finishes==1 && s.completed==newer && s.retry && second.closed,"transient failure requests retry");
            check(s.onStartJob(newer),"run can start again");
            s.permission=false; UpdateChecker.last.finish(true);
            check(s.finishes==2 && !s.retry,"revoked permission suppresses retry");
            s.permission=true; check(s.onStartJob(newer),"recover permission");
            UpdateChecker.last.finish(false);
            check(s.finishes==3 && !s.retry,"non-transient result does not retry");
            s.enabled=false; UpdateJobService.sync(s);
            check(s.jobs.cancels==1 && s.jobs.pending==null && !s.onStartJob(newer),"opt-out cancels and gates work");
          }
        }`,
    };
    const files = Object.entries(sources).map(([name, source]) => {
      const path = join(tmp, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, source);
      return path;
    });
    const classes = join(tmp, 'classes');
    mkdirSync(classes);
    const options = { encoding: 'utf8', windowsHide: true };
    const build = spawnSync('javac', ['-encoding', 'UTF-8', '--release', '8', '-d', classes, sut, ...files], options);
    assert.equal(build.status, 0, build.error?.message || build.stderr);
    const run = spawnSync('java', ['-cp', classes, 'art.niulai.android.UpdateJobHarness'], options);
    assert.equal(run.status, 0, run.error?.message || run.stderr);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
