import express from 'express';
import { 
  getPersonalities,
  createPersonality,
  updatePersonality,
  deletePersonality,
  setActivePersonality,
  generateContent,
  getLLMProviders,
  addLLMProvider,
  updateLLMProvider,
  deleteLLMProvider
} from '../controllers/aiController';
import { authenticate } from '../middleware/auth';
import { validatePersonality, validateLLMProvider, validateContentGeneration } from '../middleware/validation';

const router = express.Router();

// 所有路由都需要认证
router.use(authenticate);

// AI人格管理
router.get('/personalities', getPersonalities);
router.post('/personalities', validatePersonality, createPersonality);
router.put('/personalities/:id', validatePersonality, updatePersonality);
router.delete('/personalities/:id', deletePersonality);
router.post('/personalities/:id/activate', setActivePersonality);

// 内容生成
router.post('/generate', validateContentGeneration, generateContent);

// LLM提供商管理
router.get('/providers', getLLMProviders);
router.post('/providers', validateLLMProvider, addLLMProvider);
router.put('/providers/:id', validateLLMProvider, updateLLMProvider);
router.delete('/providers/:id', deleteLLMProvider);

export default router;
