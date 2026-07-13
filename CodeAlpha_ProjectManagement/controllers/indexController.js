// controllers/indexController.js
exports.landing = (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('landing', { title: 'TaskFlow - Manage Projects. Empower Teams.', layout: 'layouts/landing' });
};
