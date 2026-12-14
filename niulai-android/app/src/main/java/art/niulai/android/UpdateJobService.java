package art.niulai.android;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

/** Checks the same stable-release feed when the app is in the background. */
public final class UpdateJobService extends JobService {
    private static final int JOB_ID = 0x4e02;
    private static final long FIRST_RETRY_DELAY = 5 * 60_000L;
    private UpdateChecker checker;

    private static boolean enabled(Context context) {
        return context.getSharedPreferences("updates", MODE_PRIVATE).getBoolean("enabled", true);
    }

    static void sync(Context context) {
        JobScheduler jobs = context.getSystemService(JobScheduler.class);
        boolean scheduled = jobs.getPendingJob(JOB_ID) != null;
        if (!enabled(context)) {
            if (scheduled) jobs.cancel(JOB_ID);
        } else if (!scheduled) {
            JobInfo job = new JobInfo.Builder(JOB_ID, new ComponentName(context, UpdateJobService.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(UpdateChecker.CHECK_INTERVAL)
                .setPersisted(true)
                .setBackoffCriteria(FIRST_RETRY_DELAY, JobInfo.BACKOFF_POLICY_EXPONENTIAL)
                .build();
            try {
                if (jobs.schedule(job) != JobScheduler.RESULT_SUCCESS) Log.w("NiulaiUpdate", "Android declined the update job");
            } catch (IllegalStateException | IllegalArgumentException | SecurityException error) {
                Log.w("NiulaiUpdate", "Cannot schedule update job", error);
            }
        }
    }

    @Override public boolean onStartJob(JobParameters params) {
        if (!canRun()) return false;
        closeChecker();
        UpdateChecker started = new UpdateChecker(this, () -> {});
        checker = started;
        started.check(false, retry -> {
            if (checker != started) return;
            closeChecker();
            jobFinished(params, retry && canRun());
        });
        return true;
    }

    private boolean canRun() {
        return enabled(this) && AlertChannel.UPDATES.enabled(this);
    }

    private void closeChecker() {
        if (checker != null) checker.close();
        checker = null;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (checker == null || params.getJobId() != JOB_ID) return false;
        closeChecker();
        return canRun();
    }

    @Override public void onDestroy() {
        closeChecker();
        super.onDestroy();
    }
}
