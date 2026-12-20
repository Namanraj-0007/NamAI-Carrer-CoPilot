const mongoose = require('mongoose');

const { Schema } = mongoose;

const userSchema = new Schema({
  _id: { type: String },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  full_name: { type: String, required: true, trim: true, maxlength: 80 },
  password_hash: { type: String, required: true, select: false },
  activity: {type:[{_id:false,time:Number,event:String,success:Boolean}],default:[]},
  session_revision: { type: Number, default: 0 },
  ai_consent: { type: Boolean, default: false },
  created_at: { type: Number, default: Date.now },
}, { versionKey: false, collection: 'users' });

const sessionSchema = new Schema({
  _id: { type: String },
  user_id: { type: String, required: true, index: true },
  sid: {type:String,required:true},
  seen: {type:Number,required:true,index:true},
  created: {type:Number,required:true},
  device: {type:String,required:true,maxlength:64},
  expires_at: { type: Number, required: true, index: true },
}, { versionKey: false, collection: 'sessions' });

const workspaceSchema = new Schema({
  _id: { type: String },
  state_json: { type: Schema.Types.Mixed, required: true },
  updated_at: { type: Number, required: true },
}, { versionKey: false, collection: 'user_data' });

const resumeAnalysisSchema = new Schema({
  user_id: { type: String, required: true, index: true },
  resume_hash: { type: String, required: true },
  analysis: { type: Schema.Types.Mixed, required: true },
  created_at: { type: Number, default: Date.now },
}, { versionKey: false, collection: 'resume_analyses' });
resumeAnalysisSchema.index({ user_id: 1, resume_hash: 1 }, { unique: true });

const conversationMessageSchema = new Schema({
  id: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true, maxlength: 6000 },
  source: { type: String, maxlength: 40 },
  timestamp: { type: String, maxlength: 40 },
}, { _id: false });

const conversationSchema = new Schema({
  user_id: { type: String, required: true, index: true },
  title: { type: String, default: 'New conversation', maxlength: 100 },
  messages: { type: [conversationMessageSchema], default: [] },
  created_at: { type: Number, default: Date.now },
  updated_at: { type: Number, default: Date.now },
}, { versionKey: false, collection: 'conversations' });
conversationSchema.index({ user_id: 1, updated_at: -1 });

module.exports = {
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Session: mongoose.models.Session || mongoose.model('Session', sessionSchema),
  Workspace: mongoose.models.Workspace || mongoose.model('Workspace', workspaceSchema),
  ResumeAnalysis: mongoose.models.ResumeAnalysis || mongoose.model('ResumeAnalysis', resumeAnalysisSchema),
  Conversation: mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema),
};
