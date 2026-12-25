import { $, element, setAttributeValue, setText } from './desktop-ui.js';

const plugins = [
  { id: 'pro-market', name: '专业看盘工作台', category: '行情分析', description: '联动图表、盘口、行情事件和报价回放。' },
  { id: 'heatmap', name: '自选热图', category: '行情分析', description: '按市场和涨跌幅浏览自选股。' },
  { id: 'replay', name: '报价回放', category: '行情回顾', description: '回看牛来本次运行中留存的报价样本。' },
  { id: 'orderbook', name: '盘口模拟', category: '本地模拟', description: '用样例或自有盘口数据模拟成交。', external: true },
];
const catalog = new Map(plugins.map(plugin => [plugin.id, plugin]));
const actionClass = 'plugin-workshop__button';

function button(className = actionClass) {
  const control = element('button', '', className);
  control.type = 'button';
  return control;
}

function makeRow(plugin) {
  const row = element('li', '', 'plugin-workshop__item');
  row.dataset.pluginId = plugin.id;
  const icon = element('span', '', 'plugin-workshop__icon');
  icon.setAttribute('aria-hidden', 'true');
  const copy = element('div', '', 'plugin-workshop__item-copy');
  const title = element('h3', plugin.name, 'plugin-workshop__item-title');
  const description = element('p', plugin.description, 'plugin-workshop__item-description');
  const meta = element('div', '', 'plugin-workshop__item-meta');
  const status = element('span', '', 'plugin-workshop__status');
  meta.append(element('span', plugin.category), status);
  copy.append(title, description, meta);
  const actions = element('div', '', 'plugin-workshop__item-actions');
  const primary = button(), secondary = button(actionClass + ' plugin-workshop__button--quiet');
  primary.dataset.pluginId = secondary.dataset.pluginId = plugin.id;
  actions.append(primary, secondary);
  row.append(icon, copy, actions);
  return { row, status, primary, secondary };
}

function setAction(control, action, label, plugin, disabled = false) {
  control.hidden = !action;
  if (!action) {
    delete control.dataset.workshopAction;
    return;
  }
  if (control.dataset.workshopAction !== action) control.dataset.workshopAction = action;
  if (control.disabled !== disabled) control.disabled = disabled;
  setText(control, label);
  setAttributeValue(control, 'aria-label', label + ' · ' + plugin.name);
}

export function mountPluginWorkshop(root, { api, open, close, confirmUninstall, toast }) {
  const list = $('plugin-workshop-list');
  const rows = new Map(plugins.map(plugin => [plugin.id, makeRow(plugin)]));
  for (const { row } of rows.values()) list.append(row);
  const filterButtons = [...root.querySelectorAll('.plugin-workshop__tabs button')];
  const feature = $('plugin-workshop-feature');
  const featureAction = $('plugin-workshop-feature-action');
  const featureStatus = $('plugin-workshop-feature-status');
  const back = $('plugin-workshop-back');
  let filter = 'discover', settings, visible = false, pending, external, externalError = false;
  let revision = 0, returnPlugin;

  function isEnabled(id) {
    return id === 'orderbook' ? Boolean(external?.version) : settings?.[id] === true;
  }

  function paintStatus(node, enabled, label) {
    setAttributeValue(node, 'data-state', enabled ? 'enabled' : 'available');
    setText(node, label);
  }

  function render() {
    const discover = filter === 'discover';
    const featured = catalog.get('pro-market');
    const featuredEnabled = isEnabled(featured.id);
    const count = discover ? plugins.length : plugins.filter(plugin => isEnabled(plugin.id)).length;
    feature.hidden = !discover;
    paintStatus(featureStatus, featuredEnabled, featuredEnabled ? '已启用' : '未启用');
    setAction(featureAction, discover ? (featuredEnabled ? 'open' : 'enable') : null, featuredEnabled ? '打开工作台' : '启用插件', featured, !settings || Boolean(pending && !featuredEnabled));
    for (const control of filterButtons) setAttributeValue(control, 'aria-pressed', String(control.dataset.workshopFilter === filter));
    setText($('plugin-workshop-count'), discover ? count + ' 款插件' : '已启用 ' + count + ' 款');
    setText($('plugin-workshop-directory-title'), discover ? '更多插件' : '已启用的插件');
    list.hidden = count === 0;
    $('plugin-workshop-empty').hidden = count !== 0;

    for (const plugin of plugins) {
      const id = plugin.id;
      const { row, status, primary, secondary } = rows.get(id);
      const enabled = isEnabled(id);
      row.hidden = discover ? id === 'pro-market' : !enabled;
      if (row.hidden) {
        setAction(primary, null);
        setAction(secondary, null);
        continue;
      }
      if (plugin.external) {
        const label = external?.running ? '模拟中' : enabled ? '已安装' : external ? '待导入' : externalError ? '读取失败' : '读取中';
        paintStatus(status, enabled, label);
        if (enabled) {
          setAction(primary, 'open', '打开', plugin);
          setAction(secondary, discover ? null : 'uninstall', '卸载', plugin, Boolean(pending || external.running));
        } else {
          setAction(primary, 'import', '导入', plugin, Boolean(pending));
          setAction(secondary, 'open', '查看', plugin);
        }
      } else {
        paintStatus(status, enabled, enabled ? '已启用' : '未启用');
        setAction(primary, enabled ? 'open' : 'enable', enabled ? '打开' : '启用', plugin, !settings || Boolean(pending && !enabled));
        setAction(secondary, !discover && enabled ? 'disable' : null, '停用', plugin, Boolean(pending));
      }
    }
  }

  function setExternal(next) {
    external = { version: next?.version || null, running: next?.running === true };
    externalError = false;
    if (visible) render();
  }

  async function readExternal() {
    const request = ++revision;
    try {
      const next = await api.orderbook('status');
      if (request === revision) setExternal(next);
    } catch {
      if (request === revision) { externalError = true; render(); }
    }
  }

  async function mutate(plugin, action) {
    if (pending) return false;
    pending = plugin.id;
    if (plugin.external) revision++;
    render();
    let succeeded = false;
    try {
      if (plugin.external) {
        const next = await api.orderbook(action === 'import' ? 'install' : 'uninstall');
        setExternal(next);
        succeeded = action === 'uninstall' || Boolean(next.version);
      } else {
        const next = await api.settings({ workshopPlugins: { ...settings, [plugin.id]: action === 'enable' } });
        settings = next.state.settings.workshopPlugins;
        succeeded = true;
      }
    } catch (error) { toast(error.message); }
    finally { pending = null; render(); }
    if (succeeded) {
      toast(plugin.name + '已' + ({ enable: '启用', disable: '停用', import: '导入', uninstall: '卸载' })[action]);
      if (visible && filter === 'enabled' && !isEnabled(plugin.id)) filterButtons[1].focus();
    }
    return succeeded;
  }

  root.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control) return;
    const { workshopFilter, workshopAction, pluginId } = control.dataset;
    if (workshopFilter) {
      filter = workshopFilter;
      render();
      if (control.hidden || $('plugin-workshop-empty').contains(control)) filterButtons[0].focus();
      return;
    }
    const plugin = catalog.get(pluginId);
    if (!plugin || !workshopAction) return;
    if (workshopAction === 'open') {
      if (plugin.external || isEnabled(pluginId)) { returnPlugin = pluginId; open(plugin); }
      return;
    }
    if (workshopAction === 'uninstall') {
      confirmUninstall(plugin, () => mutate(plugin, workshopAction));
      return;
    }
    void mutate(plugin, workshopAction);
  });

  back.onclick = () => {
    close();
    const previous = returnPlugin === 'pro-market' && filter === 'discover' ? featureAction : rows.get(returnPlugin)?.primary;
    (previous && !previous.closest('[hidden]') ? previous : filterButtons[filter === 'discover' ? 0 : 1]).focus();
  };

  render();
  return {
    update(nextSettings, shown) {
      const changed = nextSettings && plugins.some(({ id }) => settings?.[id] !== nextSettings[id]);
      if (nextSettings) settings = nextSettings;
      const opening = shown && !visible;
      visible = shown;
      if (!shown) return;
      if (opening || changed) render();
      if (opening && !pending) void readExternal();
    },
    orderbookChanged(next) { revision++; setExternal(next); }
  };
}
