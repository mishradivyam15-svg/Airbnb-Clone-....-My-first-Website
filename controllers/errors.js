exports.pageNotFound = (req, res) => {
  res.status(404).render('404', {
    pageTitle: 'Page Not Found',
    currentPage: '404'
  });
};

exports.serverError = (err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).render('500', {
    pageTitle: 'Server Error',
    currentPage: '500',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong.'
  });
};
