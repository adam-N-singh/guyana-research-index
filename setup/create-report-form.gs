// Creates the "Report a mistake" form in your own Google account.
// 1. Open https://script.google.com and choose New project
// 2. Replace everything in the editor with this file, save, then choose Run
// 3. Google asks for permission to manage your forms. Only you can approve that
// 4. Copy the address shown in the log into site.config.json as "reportForm"
// Run it once only: each run makes another form.
function createReportForm() {
  var form = FormApp.create('Report a mistake: Guyana Research Index', true);
  form.setDescription('Tell us what is wrong with a record. We read every report before changing anything. You do not need to give your name or email.');
  form.setCollectEmail(false);
  form.setConfirmationMessage('Thank you. We will check the record.');

  form.addMultipleChoiceItem().setTitle('What is wrong?').setRequired(true).setChoiceValues([
    'It is not about Guyana', 'The title, year or type is wrong', 'It is under the wrong subject',
    'A link is broken or goes to the wrong place', 'It is listed as free but is not', 'It appears more than once', 'Something else'
  ]);
  form.addParagraphTextItem().setTitle('What should it say?')
    .setHelpText('Optional. A link that shows the right details helps. Please leave out personal information.');
  var title = form.addTextItem().setTitle('Record title').setHelpText('Filled in for you.');
  var id = form.addTextItem().setTitle('Record number').setHelpText('Filled in for you. Please leave it as it is.').setRequired(true);

  var link = form.createResponse()
    .withItemResponse(title.createResponse('RECORDTITLE'))
    .withItemResponse(id.createResponse('RECORDID'))
    .toPrefilledUrl();
  console.log('Copy this into site.config.json as "reportForm":\n' + link);
  console.log('Read reports here:\n' + form.getEditUrl());
}
