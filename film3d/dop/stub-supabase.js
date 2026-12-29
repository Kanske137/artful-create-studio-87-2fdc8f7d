module.exports = { supabase: new Proxy(function(){}, { get: () => () => ({}) }) };
