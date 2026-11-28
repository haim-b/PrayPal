import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, computed, makeObservable, observable, runInAction } from 'mobx';
import { InteractionManager } from 'mvvm-mobx';
import { RoutesManager } from 'mvvm-lib-local';
import { t } from '../../../i18n';
import { SettingsManager } from '../../../managers/settings/SettingsManager';
import { PageViewModelBase } from '../../common/PageViewModelBase';
import {
    convert,
    findUnit,
    formatAmount,
    parseAmount,
    unitsOf,
    type Unit,
    type UnitsCategory,
    type UnitsOpinion,
} from './units';

export interface UnitRow {
    readonly unit: Unit;
    /** The amount in this unit, or "" when nothing (or nothing valid) is typed. */
    readonly amount: string;
    readonly isSelected: boolean;
}

/** The unit each category starts from. */
const DEFAULT_UNIT: Readonly<Record<UnitsCategory, string>> = { length: 'amah', volume: 'reviit' };

const OPINION_KEY = 'UnitsOpinion';
const CATEGORY_KEY = 'UnitsCategory';

/** Converts the measures of Chazal and today's (issue #56). The opinion and the category are remembered. */
@injectable()
export class UnitsViewModel extends PageViewModelBase {
    @observable category: UnitsCategory = 'length';
    @observable opinion: UnitsOpinion = 'naeh';
    @observable amountText = '1';
    @observable unitKey = DEFAULT_UNIT.length;

    constructor(
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
        @inject(RoutesManager) routesManager: RoutesManager,
        @inject(InteractionManager) interactionManager: InteractionManager,
        @inject(Logger) logger: Logger,
    ) {
        super(interactionManager, logger, routesManager);
        makeObservable(this);
        void this.restore();
    }

    get title(): string {
        return t('UnitsTitle');
    }

    @computed get units(): readonly Unit[] {
        return unitsOf(this.category);
    }

    @computed get unit(): Unit {
        return findUnit(this.unitKey) ?? this.units[0];
    }

    @computed get amount(): number | undefined {
        return parseAmount(this.amountText);
    }

    @computed get isAmountValid(): boolean {
        return this.amount !== undefined || this.amountText.trim() === '';
    }

    /** Every unit of the category, Chazal's first, with the amount in it. */
    @computed get rows(): readonly UnitRow[] {
        const amount = this.amount;
        return this.units.map((unit) => ({
            unit,
            amount: amount === undefined ? '' : formatAmount(convert(amount, this.unit, unit, this.opinion)),
            isSelected: unit.key === this.unit.key,
        }));
    }

    @computed get traditionalRows(): readonly UnitRow[] {
        return this.rows.filter((row) => row.unit.isTraditional);
    }

    @computed get modernRows(): readonly UnitRow[] {
        return this.rows.filter((row) => !row.unit.isTraditional);
    }

    @computed get opinionDetails(): string {
        return this.opinion === 'naeh' ? t('UnitsOpinionNaehDetails') : t('UnitsOpinionChazonIshDetails');
    }

    @action.bound setAmountText(text: string): void {
        this.amountText = text;
    }

    @action.bound setUnit(key: string): void {
        if (findUnit(key)?.category === this.category) {
            this.unitKey = key;
        }
    }

    /** Converts from `key` instead, keeping the amount: 1 amah becomes 48 cm when ס״מ is chosen. */
    @action.bound convertFrom(key: string): void {
        const to = findUnit(key);
        const amount = this.amount;
        if (!to || to.category !== this.category || to.key === this.unit.key) {
            return;
        }
        if (amount !== undefined) {
            // Plain digits, so the amount can be edited (no thousands separators).
            this.amountText = String(Number(convert(amount, this.unit, to, this.opinion).toPrecision(6)));
        }
        this.unitKey = key;
    }

    @action.bound setCategory(category: UnitsCategory): void {
        if (category === this.category) {
            return;
        }
        this.category = category;
        this.unitKey = DEFAULT_UNIT[category];
        this.amountText = '1';
        void this.settingsManager.setValue(CATEGORY_KEY, category);
    }

    @action.bound setOpinion(opinion: UnitsOpinion): void {
        this.opinion = opinion;
        void this.settingsManager.setValue(OPINION_KEY, opinion);
    }

    private async restore(): Promise<void> {
        const [opinion, category] = await Promise.all([
            this.settingsManager.getValue(OPINION_KEY),
            this.settingsManager.getValue(CATEGORY_KEY),
        ]);
        runInAction(() => {
            if (opinion === 'naeh' || opinion === 'chazonIsh') {
                this.opinion = opinion;
            }
            if ((category === 'length' || category === 'volume') && category !== this.category) {
                this.category = category;
                this.unitKey = DEFAULT_UNIT[category];
            }
        });
    }
}
