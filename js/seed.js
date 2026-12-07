(function () {
  window.Cadence = window.Cadence || {};

  function createStandardTemplates(weekParity) {
    const today = new Date();
    const Utils = window.Cadence.Utils;
    return [
      {
        id: 'cad_metrics',
        title: 'Weekly KPI & SLA Metrics Check-in',
        notes: 'Review queue volume, response time trend, escalations, and any outliers.',
        cadence: 'weekly',
        category: 'metrics',
        scope: 'team',
        targetReportIds: [],
        biweeklyParity: weekParity,
        dueDate: '',
        active: true,
        archived: false,
        createdAt: today.toISOString()
      },
      {
        id: 'cad_workload',
        title: 'Capacity, Priorities & Blockers Pulse',
        notes: 'Confirm top 2 priorities for the week and identify anything waiting on cross-team help.',
        cadence: 'weekly',
        category: 'checkin',
        scope: 'team',
        targetReportIds: [],
        biweeklyParity: weekParity,
        dueDate: '',
        active: true,
        archived: false,
        createdAt: today.toISOString()
      },
      {
        id: 'cad_growth',
        title: 'Career Growth & Skill Stretch Check-in',
        notes: 'Biweekly pulse on visibility, stretch projects, and upcoming feedback cycles.',
        cadence: 'biweekly',
        category: 'goal',
        scope: 'team',
        targetReportIds: [],
        biweeklyParity: weekParity,
        dueDate: '',
        active: true,
        archived: false,
        createdAt: today.toISOString()
      },
      {
        id: 'cad_pto',
        title: 'Upcoming PTO & Coverage Handoff',
        notes: 'Verify upcoming out-of-office dates and assign backup owners early.',
        cadence: 'biweekly',
        category: 'checkin',
        scope: 'team',
        targetReportIds: [],
        biweeklyParity: (weekParity + 1) % 2,
        dueDate: '',
        active: true,
        archived: false,
        createdAt: today.toISOString()
      }
    ];
  }

  function createEmptyWorkspace(keepTemplates) {
    const Utils = window.Cadence.Utils;
    const wk = Utils.getISOWeekInfo(new Date());
    return {
      version: 1,
      isDemo: false,
      settings: {
        managerName: '',
        standupTimeLabel: 'Daily Standup'
      },
      reports: [],
      standup: {
        items: [],
        history: []
      },
      cadenceItems: keepTemplates ? createStandardTemplates(wk.parity) : [],
      cadenceCompletions: {},
      followUps: [],
      meetings: [],
      reminders: [],
      upward: {
        managerName: 'My Manager',
        managerCadence: 'Weekly',
        directorName: 'My Director',
        directorCadence: 'Monthly',
        items: [],
        history: []
      }
    };
  }

  function createDemoWorkspace() {
    const Utils = window.Cadence.Utils;
    const today = new Date();
    const wk = Utils.getISOWeekInfo(today);
    const todayISO = Utils.toISODate(today);
    const yesterdayISO = Utils.toISODate(Utils.addDays(today, -1));
    const inTwoDaysISO = Utils.toISODate(Utils.addDays(today, 2));
    const inThreeDaysISO = Utils.toISODate(Utils.addDays(today, 3));
    const inSixDaysISO = Utils.toISODate(Utils.addDays(today, 6));
    const oneWeekAgoISO = Utils.toISODate(Utils.addDays(today, -7));
    const twoWeeksAgoISO = Utils.toISODate(Utils.addDays(today, -14));
    const trainingDueISO = Utils.toISODate(Utils.addDays(today, 12));
    const workshopDueISO = Utils.toISODate(Utils.addDays(today, 19));

    const templates = createStandardTemplates(wk.parity);
    templates.push(
      {
        id: 'cad_security_training',
        title: 'Upcoming: Annual Security & Data Handling Training',
        notes: 'Remind everyone to complete the 45-min LMS module before the deadline and confirm completion.',
        cadence: 'once',
        category: 'training',
        scope: 'team',
        targetReportIds: [],
        biweeklyParity: wk.parity,
        dueDate: trainingDueISO,
        active: true,
        archived: false,
        createdAt: Utils.addDays(today, -5).toISOString()
      },
      {
        id: 'cad_oncall_shadow',
        title: 'Incident Escalation Shadowing Activity',
        notes: 'Confirm pairing schedule for the new escalation playbook rollout.',
        cadence: 'once',
        category: 'activity',
        scope: 'selected',
        targetReportIds: ['rep_maya', 'rep_devon'],
        biweeklyParity: wk.parity,
        dueDate: workshopDueISO,
        active: true,
        archived: false,
        createdAt: Utils.addDays(today, -3).toISOString()
      }
    );

    const completions = {};
    // Show partial progress on this week's metrics & security training so the team tracker shines right away
    completions[`cad_metrics::rep_maya::${wk.key}`] = today.toISOString();
    completions[`cad_security_training::rep_maya::once`] = Utils.addDays(today, -1).toISOString();
    completions[`cad_security_training::rep_priya::once`] = Utils.addDays(today, -2).toISOString();

    return {
      version: 1,
      isDemo: true,
      settings: {
        managerName: '',
        standupTimeLabel: 'Daily Standup'
      },
      reports: [
        {
          id: 'rep_maya',
          name: 'Maya Chen',
          role: 'Senior Support Engineer',
          cadence: 'weekly',
          meetingDay: 'Tuesday',
          colorIndex: 0,
          notes: 'Leading Q4 escalation runbook refresh.',
          archived: false
        },
        {
          id: 'rep_devon',
          name: 'Devon Brooks',
          role: 'Technical Account Specialist',
          cadence: 'weekly',
          meetingDay: 'Wednesday',
          colorIndex: 1,
          notes: 'Ramping up on enterprise onboarding queue.',
          archived: false
        },
        {
          id: 'rep_priya',
          name: 'Priya Nair',
          role: 'Operations Analyst',
          cadence: 'weekly',
          meetingDay: 'Thursday',
          colorIndex: 2,
          notes: 'Owns weekly KPI scorecard automation.',
          archived: false
        },
        {
          id: 'rep_lucas',
          name: 'Lucas Alvarez',
          role: 'Solutions Engineer',
          cadence: 'biweekly',
          meetingDay: 'Friday',
          colorIndex: 3,
          notes: 'Paired with product engineering on API triage.',
          archived: false
        }
      ],
      standup: {
        items: [
          {
            id: 'st_1',
            text: 'Annual Security Training deadline (12 days left)',
            context: 'Remind the team to complete the 45-min LMS module before deadline; will confirm status individually in 1:1s.',
            tag: 'announcement',
            reportId: null,
            targetDate: todayISO,
            pinned: true,
            done: false,
            createdAt: today.toISOString()
          },
          {
            id: 'st_2',
            text: 'EU webhook latency blocker (#4821)',
            context: 'Check whether overnight patch lowered retry timeouts or if we need an engineering escalation before noon.',
            tag: 'blocker',
            reportId: 'rep_maya',
            targetDate: todayISO,
            pinned: true,
            done: false,
            createdAt: today.toISOString()
          },
          {
            id: 'st_3',
            text: 'Shoutout: Automated CSAT dashboard is live',
            context: 'Highlight Priya’s launch and remind everyone the dashboard link is pinned in team chat.',
            tag: 'flag',
            reportId: 'rep_priya',
            targetDate: todayISO,
            pinned: false,
            done: false,
            createdAt: today.toISOString()
          },
          {
            id: 'st_5',
            text: 'Release freeze window & weekend on-call handoff',
            context: 'Confirm who owns primary and backup coverage before Friday 3 PM freeze starts.',
            tag: 'announcement',
            reportId: null,
            targetDate: inTwoDaysISO,
            pinned: false,
            done: false,
            createdAt: today.toISOString()
          },
          {
            id: 'st_4',
            text: 'Thursday afternoon customer migration coverage',
            context: 'Verify queue handoff during the 2–4 PM migration window.',
            tag: 'question',
            reportId: 'rep_devon',
            targetDate: todayISO,
            pinned: false,
            done: true,
            createdAt: today.toISOString()
          }
        ],
        history: [
          {
            id: 'sth_prev',
            date: yesterdayISO,
            items: [
              { text: 'Confirmed Monday queue triage rotation', tag: 'flag', reportName: 'Whole Team' },
              { text: 'Shared draft Q4 metrics target with leads', tag: 'announcement', reportName: 'Priya Nair' }
            ]
          }
        ]
      },
      cadenceItems: templates,
      cadenceCompletions: completions,
      followUps: [
        {
          id: 'fu_1',
          reportId: 'rep_maya',
          text: 'Share revised escalation handoff checklist with the team before Friday',
          owner: 'report',
          source: 'gemini',
          originDate: oneWeekAgoISO,
          dueHint: 'before Friday',
          flagged: true,
          note: '',
          done: false,
          doneAt: null,
          meetingId: 'mtg_maya_1',
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'fu_2',
          reportId: 'rep_maya',
          text: 'Send Maya the nomination link for the Q1 staff engineering mentorship cohort',
          owner: 'me',
          source: 'gemini',
          originDate: oneWeekAgoISO,
          dueHint: 'next week',
          flagged: false,
          note: '',
          done: false,
          doneAt: null,
          meetingId: 'mtg_maya_1',
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'fu_3',
          reportId: 'rep_devon',
          text: 'Audit top 5 recurring onboarding tickets and propose macro templates',
          owner: 'report',
          source: 'gemini',
          originDate: twoWeeksAgoISO,
          dueHint: 'by next 1:1',
          flagged: true,
          note: 'Was blocked by customer summit last week — revisit status.',
          done: false,
          doneAt: null,
          meetingId: 'mtg_devon_1',
          createdAt: Utils.addDays(today, -14).toISOString()
        },
        {
          id: 'fu_4',
          reportId: 'rep_devon',
          text: 'Connect Devon with Maya for incident escalation shadowing sessions',
          owner: 'me',
          source: 'gemini',
          originDate: oneWeekAgoISO,
          dueHint: '',
          flagged: false,
          note: '',
          done: false,
          doneAt: null,
          meetingId: 'mtg_devon_2',
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'fu_5',
          reportId: 'rep_priya',
          text: 'Add biweekly SLA breach breakdown tab to the team metrics sheet',
          owner: 'report',
          source: 'gemini',
          originDate: oneWeekAgoISO,
          dueHint: 'by Thursday',
          flagged: false,
          note: '',
          done: false,
          doneAt: null,
          meetingId: 'mtg_priya_1',
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'fu_6',
          reportId: 'rep_lucas',
          text: 'Review API deprecation FAQ draft with product partner',
          owner: 'both',
          source: 'gemini',
          originDate: twoWeeksAgoISO,
          dueHint: 'next biweekly 1:1',
          flagged: false,
          note: '',
          done: false,
          doneAt: null,
          meetingId: 'mtg_lucas_1',
          createdAt: Utils.addDays(today, -14).toISOString()
        }
      ],
      meetings: [
        {
          id: 'mtg_maya_1',
          reportId: 'rep_maya',
          date: oneWeekAgoISO,
          source: 'gemini',
          summary: 'Discussed escalation handoff bottlenecks and Maya’s interest in mentoring newer engineers in Q1. Queue metrics remained above 96% SLA.',
          rawNotes: 'Summary\nDiscussed escalation handoff bottlenecks and Maya’s interest in mentoring newer engineers in Q1.\n\nSuggested next steps\n- Maya will share revised escalation handoff checklist with the team before Friday.\n- Manager to send Maya the nomination link for the Q1 staff engineering mentorship cohort.',
          coveredCadenceTitles: ['Weekly KPI & SLA Metrics Check-in', 'Capacity, Priorities & Blockers Pulse'],
          createdFollowUpIds: ['fu_1', 'fu_2'],
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'mtg_devon_2',
          reportId: 'rep_devon',
          date: oneWeekAgoISO,
          source: 'gemini',
          summary: 'Checked in after customer summit week. Agreed to pair Devon with Maya on incident escalation shadowing and revisit the onboarding macro audit.',
          rawNotes: 'Suggested next steps\n- Connect Devon with Maya for incident escalation shadowing sessions.',
          coveredCadenceTitles: ['Weekly KPI & SLA Metrics Check-in'],
          createdFollowUpIds: ['fu_4'],
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'mtg_devon_1',
          reportId: 'rep_devon',
          date: twoWeeksAgoISO,
          source: 'gemini',
          summary: 'Reviewed enterprise onboarding queue patterns; identified repetitive setup questions that could be templatized.',
          rawNotes: 'Suggested next steps\n- Devon will audit top 5 recurring onboarding tickets and propose macro templates by next 1:1.',
          coveredCadenceTitles: ['Weekly KPI & SLA Metrics Check-in', 'Career Growth & Skill Stretch Check-in'],
          createdFollowUpIds: ['fu_3'],
          createdAt: Utils.addDays(today, -14).toISOString()
        },
        {
          id: 'mtg_priya_1',
          reportId: 'rep_priya',
          date: oneWeekAgoISO,
          source: 'gemini',
          summary: 'Walked through automated CSAT dashboard prototype and agreed on adding an SLA breach breakdown tab for biweekly reviews.',
          rawNotes: 'Suggested next steps\n- Priya will add biweekly SLA breach breakdown tab to the team metrics sheet by Thursday.',
          coveredCadenceTitles: ['Weekly KPI & SLA Metrics Check-in'],
          createdFollowUpIds: ['fu_5'],
          createdAt: Utils.addDays(today, -7).toISOString()
        },
        {
          id: 'mtg_lucas_1',
          reportId: 'rep_lucas',
          date: twoWeeksAgoISO,
          source: 'gemini',
          summary: 'Biweekly sync on API triage workload and upcoming deprecation communication plan.',
          rawNotes: 'Suggested next steps\n- Lucas and Manager to review API deprecation FAQ draft with product partner before next biweekly 1:1.',
          coveredCadenceTitles: ['Career Growth & Skill Stretch Check-in'],
          createdFollowUpIds: ['fu_6'],
          createdAt: Utils.addDays(today, -14).toISOString()
        }
      ],
      reminders: [
        {
          id: 'rem_1',
          text: 'Approve Q4 contractor renewal request in procurement portal',
          notes: 'Verify hours cap with finance before signing off.',
          priority: 'high',
          category: 'admin',
          dueDate: inThreeDaysISO,
          done: false,
          doneAt: null,
          createdAt: Utils.addDays(today, -2).toISOString()
        },
        {
          id: 'rem_2',
          text: 'Draft Q1 team hiring justification and headcount proposal',
          notes: 'Pull ticket volume growth numbers from Priya’s scorecard.',
          priority: 'normal',
          category: 'people',
          dueDate: '',
          done: false,
          doneAt: null,
          createdAt: Utils.addDays(today, -1).toISOString()
        },
        {
          id: 'rem_3',
          text: 'Review annual calibration guidelines ahead of leadership sync',
          notes: '',
          priority: 'normal',
          category: 'review',
          dueDate: inSixDaysISO,
          done: false,
          doneAt: null,
          createdAt: today.toISOString()
        }
      ],
      upward: {
        managerName: 'My Manager',
        managerCadence: 'Weekly',
        directorName: 'My Director',
        directorCadence: 'Monthly',
        items: [
          {
            id: 'up_1',
            audience: 'manager',
            text: 'Align on Q1 headcount request and timing to open backfill req',
            notes: 'Bring Priya’s queue growth chart to show ticket volume increase.',
            category: 'decision',
            priority: true,
            done: false,
            createdAt: Utils.addDays(today, -2).toISOString()
          },
          {
            id: 'up_2',
            audience: 'manager',
            text: 'Flag Maya’s escalation runbook work for Q4 visibility / recognition',
            notes: 'Reduced average tier-2 handoff time over the past two sprints.',
            category: 'win',
            priority: false,
            done: false,
            createdAt: Utils.addDays(today, -1).toISOString()
          },
          {
            id: 'up_3',
            audience: 'skip',
            text: 'Get director perspective on H1 support-to-engineering escalation model',
            notes: 'Ask whether API triage ownership is shifting in next quarter’s org plan.',
            category: 'strategy',
            priority: true,
            done: false,
            createdAt: Utils.addDays(today, -4).toISOString()
          },
          {
            id: 'up_4',
            audience: 'skip',
            text: 'Ask for feedback on executive reporting cadence for monthly leadership reviews',
            notes: '',
            category: 'career',
            priority: false,
            done: false,
            createdAt: today.toISOString()
          }
        ],
        history: [
          {
            id: 'uph_1',
            date: oneWeekAgoISO,
            audience: 'manager',
            audienceLabel: 'My Manager',
            items: [
              {
                text: 'Reviewed Q4 SLA targets and contractor renewal timeline',
                category: 'decision',
                notes: 'Greenlit submitting renewal through procurement by next week.'
              },
              {
                text: 'Shared early draft of annual security training completion tracker',
                category: 'discussion',
                notes: ''
              }
            ]
          }
        ]
      }
    };
  }

  window.Cadence.Seed = {
    createStandardTemplates,
    createEmptyWorkspace,
    createDemoWorkspace
  };
})();
