/* The member app moved to /app. Old links (bookmarks, and email links already sent) used #routes on this page:
   send them to the same place in the new app, keeping any sign-in tokens in the link. */
(function () {
  var h = location.hash.slice(1);
  if (!h) return;
  var to = null;
  if (/(^|&)(access_token|error_description|error_code|type)=/.test(h)) to = /type=recovery/.test(h) ? '/app/reset' : '/app/';
  else {
    var m = h.match(/^join-(company|university|community|student)$/);
    var map = { signin: '/app/sign-in', join: '/app/join', check: '/app/sign-in', reset: '/app/reset', account: '/app/', welcome: '/app/welcome',
      profile: '/app/profile', members: '/app/members', projects: '/app/projects', hub: '/app/hub',
      company: '/app/application', university: '/app/application', community: '/app/application', student: '/app/application' };
    if (m) to = '/app/join?type=' + m[1];
    else if (map[h]) to = map[h];
    else if (/^as-/.test(h)) to = '/app/hub/members';
  }
  if (to) location.replace(to + (to.indexOf('/app/') === 0 && /access_token|error_/.test(h) ? '#' + h : ''));
})();
