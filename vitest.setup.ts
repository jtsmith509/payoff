import fc from 'fast-check';

// fast-check can shrink some double-valued counterexamples for minutes without
// converging, which turns a failing property into a hung CI job. Cap every
// property run (generation + shrinking) and report an interrupt as a failure,
// with the best counterexample found so far.
fc.configureGlobal({ interruptAfterTimeLimit: 10_000, markInterruptAsFailure: true });
