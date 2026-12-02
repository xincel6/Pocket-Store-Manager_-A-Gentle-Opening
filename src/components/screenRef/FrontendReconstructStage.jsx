import { ArrowLeft, Image as ImageIcon } from 'lucide-react';

/**
 * 「页面骨架 → 参考图重构」的独立工作区。
 *
 * 这里只负责页面结构，不重复任何业务判断：
 * - 上传槽、旧识别兼容区与新候选面板仍由 `ScreenReferencePanel` 组合；
 * - 是否能识别/构建/验证/采用全部来自 `buildFrontendReconstructView`；
 * - 返回模板库只派发相位，不改写任何项目资料。
 */
export default function FrontendReconstructStage({ onBack, backDisabled = false, children }) {
  return (
    <section className="frontend-reconstruct-stage" aria-label="参考图重构工作区">
      <header className="frontend-reconstruct-stage-head">
        <div className="frontend-reconstruct-stage-copy">
          <span className="section-kicker">页面骨架</span>
          <h2>
            <ImageIcon size={20} aria-hidden="true" />
            参考图重构
          </h2>
          <p>
            上传一张参考截图，先识别可支持的布局与能力，再生成项目私有的候选前端。
            识别结果和候选会随项目保存；重开项目后直接恢复，不会自动重新调用模型。
          </p>
        </div>
        <button
          type="button"
          id="frontend-reconstruct-back"
          className="btn btn-ghost frontend-reconstruct-back"
          onClick={onBack}
          disabled={backDisabled}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          返回模板库匹配
        </button>
      </header>
      <div className="frontend-reconstruct-stage-body">{children}</div>
    </section>
  );
}
